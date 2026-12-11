/**
 * Call statistics that combine both places calls are stored:
 *
 *  1. Lead.activities (type "call")  – calls logged from the CRM dialer.
 *  2. CallRecording                  – calls recorded on staff phones and synced
 *                                      by the mobile app. Most calls live here.
 *
 * Reports used to count only (1), so the dashboard, Leaderboard and Reports
 * showed 0 calls while thousands of recordings existed.
 *
 * The two sources can overlap (a call logged in the CRM and also recorded), so
 * they are never added together. For each caller, the source with more calls
 * in the period is used. This never double-counts and never under-counts
 * compared with the old behaviour.
 */
const mongoose = require('mongoose');
const Lead = require('../../database/models/Lead');
const CallRecording = require('../../database/models/CallRecording');

const IST_OFFSET_MS = 330 * 60 * 1000;

/** Midnight of the given day in India time, as a UTC Date. */
function istDayStart(date = new Date()) {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST_OFFSET_MS);
}

const NOT_CONNECTED = ['missed', 'failed', 'busy', 'no_answer', 'rejected'];

const toId = (v) => {
  if (!v) return null;
  if (v instanceof mongoose.Types.ObjectId) return v;
  return mongoose.Types.ObjectId.isValid(v) ? new mongoose.Types.ObjectId(String(v)) : null;
};

/** Per-caller stats from Lead.activities. */
async function activityStatsByUser({ start, end, userId } = {}) {
  const match = { 'activities.type': 'call' };
  if (start || end) {
    match['activities.createdAt'] = {};
    if (start) match['activities.createdAt'].$gte = start;
    if (end) match['activities.createdAt'].$lte = end;
  }
  const uid = toId(userId);
  if (uid) match['activities.performedBy'] = uid;

  return Lead.aggregate([
    { $unwind: '$activities' },
    { $match: match },
    {
      $group: {
        _id: '$activities.performedBy',
        totalCalls: { $sum: 1 },
        totalDuration: { $sum: { $ifNull: ['$activities.callDuration', 0] } },
        connectedCalls: { $sum: { $cond: [{ $eq: ['$activities.callStatus', 'connected'] }, 1, 0] } },
        firstCall: { $min: '$activities.createdAt' },
        lastCall: { $max: '$activities.createdAt' },
      },
    },
  ]);
}

/** Per-caller stats from synced call recordings. */
async function recordingStatsByUser({ start, end, userId } = {}) {
  const match = {};
  if (start || end) {
    match.recordedAt = {};
    if (start) match.recordedAt.$gte = start;
    if (end) match.recordedAt.$lte = end;
  }
  const uid = toId(userId);
  if (uid) match.user = uid;

  return CallRecording.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$user',
        totalCalls: { $sum: 1 },
        totalDuration: { $sum: { $ifNull: ['$duration', 0] } },
        connectedCalls: {
          $sum: {
            $cond: [
              { $and: [{ $gt: [{ $ifNull: ['$duration', 0] }, 0] }, { $not: [{ $in: ['$callStatus', NOT_CONNECTED] }] }] },
              1,
              0,
            ],
          },
        },
        firstCall: { $min: '$recordedAt' },
        lastCall: { $max: '$recordedAt' },
      },
    },
  ]);
}

/**
 * For each caller keep the row from whichever source has more calls.
 * Pure function (exported for tests).
 */
function mergeByUser(activityRows = [], recordingRows = []) {
  const byUser = new Map();
  const put = (row, source) => {
    const key = row._id ? String(row._id) : 'unknown';
    const current = byUser.get(key);
    if (!current || (row.totalCalls || 0) > (current.totalCalls || 0)) {
      byUser.set(key, { ...row, source });
    }
  };
  activityRows.forEach((r) => put(r, 'crm'));
  recordingRows.forEach((r) => put(r, 'recordings'));
  return Array.from(byUser.values());
}

/** Combined per-caller stats for a period. */
async function callStatsByUser(opts = {}) {
  const [activity, recordings] = await Promise.all([
    activityStatsByUser(opts),
    recordingStatsByUser(opts),
  ]);
  return mergeByUser(activity, recordings);
}

/** Totals across all callers (or one caller when userId is given). */
async function callTotals(opts = {}) {
  const rows = await callStatsByUser(opts);
  return rows.reduce(
    (acc, r) => ({
      count: acc.count + (r.totalCalls || 0),
      duration: acc.duration + (r.totalDuration || 0),
      connected: acc.connected + (r.connectedCalls || 0),
    }),
    { count: 0, duration: 0, connected: 0 }
  );
}

module.exports = {
  istDayStart,
  mergeByUser,
  activityStatsByUser,
  recordingStatsByUser,
  callStatsByUser,
  callTotals,
};
