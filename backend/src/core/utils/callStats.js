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

// Call-recorder apps name files like "9876543210_2026-09-17_14.38.24.178.aac".
// That date is when the call happened (India time). When a phone syncs a backlog,
// recordedAt is the upload time, so the filename date is preferred.
const FILENAME_DATE_RE = /(20\d{2})-?(\d{2})-?(\d{2})[_ T-](\d{2})[.:-]?(\d{2})[.:-]?(\d{2})/;

/** JS version of the same rule, for the upload route. Returns a Date or null. */
function callDateFromFilename(name) {
  const m = String(name || '').match(FILENAME_DATE_RE);
  if (!m) return null;
  const [, y, mo, d, h, mi, sec] = m.map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || sec > 59) return null;
  const utcMs = Date.UTC(y, mo - 1, d, h, mi, sec) - IST_OFFSET_MS;
  const date = new Date(utcMs);
  if (Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 24 * 3600 * 1000) return null;
  return date;
}

/** Aggregation expression: call time from the filename, else recordedAt. */
const CALL_AT_EXPR = {
  $let: {
    vars: { m: { $regexFind: { input: { $ifNull: ['$originalName', ''] }, regex: FILENAME_DATE_RE.source } } },
    in: {
      $cond: [
        { $ne: ['$$m', null] },
        {
          $dateFromString: {
            dateString: {
              $concat: [
                { $arrayElemAt: ['$$m.captures', 0] }, '-',
                { $arrayElemAt: ['$$m.captures', 1] }, '-',
                { $arrayElemAt: ['$$m.captures', 2] }, 'T',
                { $arrayElemAt: ['$$m.captures', 3] }, ':',
                { $arrayElemAt: ['$$m.captures', 4] }, ':',
                { $arrayElemAt: ['$$m.captures', 5] },
              ],
            },
            timezone: 'Asia/Kolkata',
            onError: '$recordedAt',
            onNull: '$recordedAt',
          },
        },
        '$recordedAt',
      ],
    },
  },
};

/** Per-caller stats from synced call recordings, dated by when the call happened. */
async function recordingStatsByUser({ start, end, userId } = {}) {
  const pre = {};
  const uid = toId(userId);
  if (uid) pre.user = uid;

  const dateMatch = {};
  if (start || end) {
    dateMatch.callAt = {};
    if (start) dateMatch.callAt.$gte = start;
    if (end) dateMatch.callAt.$lte = end;
  }

  return CallRecording.aggregate([
    { $match: pre },
    { $addFields: { callAt: CALL_AT_EXPR } },
    { $match: dateMatch },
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
        firstCall: { $min: '$callAt' },
        lastCall: { $max: '$callAt' },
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

/**
 * Calls per India-time day for the last `days` days (recordings dated by
 * filename call time). Per day the larger of CRM-logged calls and recordings
 * is used, as in callStatsByUser.
 */
async function callTrend({ days = 14, userId } = {}) {
  const n = Math.min(Math.max(parseInt(days, 10) || 14, 1), 90);
  const start = istDayStart(new Date(Date.now() - (n - 1) * 24 * 3600 * 1000));
  const uid = toId(userId);
  const dayExpr = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: field, timezone: 'Asia/Kolkata' } });

  const [recRows, actRows] = await Promise.all([
    CallRecording.aggregate([
      { $match: uid ? { user: uid } : {} },
      { $addFields: { callAt: CALL_AT_EXPR } },
      { $match: { callAt: { $gte: start } } },
      {
        $group: {
          _id: dayExpr('$callAt'),
          calls: { $sum: 1 },
          duration: { $sum: { $ifNull: ['$duration', 0] } },
          connected: {
            $sum: {
              $cond: [
                { $and: [{ $gt: [{ $ifNull: ['$duration', 0] }, 0] }, { $not: [{ $in: ['$callStatus', NOT_CONNECTED] }] }] },
                1,
                0,
              ],
            },
          },
          callers: { $addToSet: '$user' },
        },
      },
    ]),
    Lead.aggregate([
      { $unwind: '$activities' },
      { $match: { 'activities.type': 'call', 'activities.createdAt': { $gte: start }, ...(uid ? { 'activities.performedBy': uid } : {}) } },
      {
        $group: {
          _id: dayExpr('$activities.createdAt'),
          calls: { $sum: 1 },
          duration: { $sum: { $ifNull: ['$activities.callDuration', 0] } },
          connected: { $sum: { $cond: [{ $eq: ['$activities.callStatus', 'connected'] }, 1, 0] } },
          callers: { $addToSet: '$activities.performedBy' },
        },
      },
    ]),
  ]);

  const pick = new Map();
  [...actRows, ...recRows].forEach((r) => {
    const cur = pick.get(r._id);
    if (!cur || r.calls > cur.calls) pick.set(r._id, r);
  });

  const out = [];
  for (let i = 0; i < n; i += 1) {
    const d = new Date(start.getTime() + i * 24 * 3600 * 1000 + IST_OFFSET_MS).toISOString().slice(0, 10);
    const r = pick.get(d);
    out.push({
      date: d,
      calls: r ? r.calls : 0,
      connected: r ? r.connected : 0,
      duration: r ? r.duration : 0,
      callers: r ? (r.callers || []).filter(Boolean).length : 0,
    });
  }
  return out;
}

module.exports = {
  istDayStart,
  callTrend,
  callDateFromFilename,
  CALL_AT_EXPR,
  mergeByUser,
  activityStatsByUser,
  recordingStatsByUser,
  callStatsByUser,
  callTotals,
};
