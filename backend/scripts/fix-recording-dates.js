#!/usr/bin/env node
/**
 * One-time fix for call recordings whose date is the upload time instead of
 * the call time (happens when a phone syncs a backlog of old recordings).
 *
 * For each recording whose filename contains the call date/time, sets
 * recordedAt / callDate / callTime (India time) from the filename.
 *
 * Dry run by default (prints what would change). To apply:
 *   node scripts/fix-recording-dates.js --apply
 * Run inside the backend container so MONGODB_URI is set, e.g.
 *   docker compose exec backend node scripts/fix-recording-dates.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const CallRecording = require('../src/database/models/CallRecording');
const { callDateFromFilename } = require('../src/core/utils/callStats');

const APPLY = process.argv.includes('--apply');
const MIN_DIFF_MS = 10 * 60 * 1000; // ignore differences under 10 minutes

function istParts(date) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).reduce((acc, x) => ({ ...acc, [x.type]: x.value }), {});
  return { callDate: `${p.year}-${p.month}-${p.day}`, callTime: `${p.hour}:${p.minute}:${p.second}` };
}

(async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) { console.error('MONGODB_URI is not set.'); process.exit(1); }
  await mongoose.connect(uri);

  let checked = 0; let toFix = 0;
  const ops = [];
  const cursor = CallRecording.find({}, { originalName: 1, recordedAt: 1, callDate: 1, callTime: 1 }).lean().cursor();
  for await (const r of cursor) {
    checked += 1;
    const real = callDateFromFilename(r.originalName);
    if (!real) continue;
    const current = r.recordedAt ? new Date(r.recordedAt).getTime() : 0;
    if (Math.abs(real.getTime() - current) < MIN_DIFF_MS) continue;
    toFix += 1;
    const { callDate, callTime } = istParts(real);
    if (toFix <= 10) console.log(`${r.originalName}: ${r.callDate} ${r.callTime} -> ${callDate} ${callTime}`);
    ops.push({ updateOne: { filter: { _id: r._id }, update: { $set: { recordedAt: real, callDate, callTime } } } });
  }

  console.log(`Checked ${checked} recordings; ${toFix} have a different call date in their filename.`);
  if (APPLY && ops.length) {
    for (let i = 0; i < ops.length; i += 500) await CallRecording.bulkWrite(ops.slice(i, i + 500));
    console.log(`Updated ${ops.length} recordings.`);
  } else if (!APPLY) {
    console.log('Dry run only. Re-run with --apply to save.');
  }
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
