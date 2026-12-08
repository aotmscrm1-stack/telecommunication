// Removes the TODO entries, Activity Schedule and Email CRM records that belong to
// the Kiran account (formerly "moeen"), so the renamed account starts clean.
// Dry run: node scripts/purge_kiran_legacy_data.js
// Apply:   node scripts/purge_kiran_legacy_data.js --apply
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Todo = require('../src/database/models/Todo');
const FollowUp = require('../src/database/models/FollowUp');
const EmployeeDailyActivitySchedule = require('../src/database/models/EmployeeDailyActivitySchedule');
const DailyActivity = require('../src/database/models/DailyActivity');
const EmailLog = require('../src/database/models/EmailLog');

const TARGET_ID = '6abe233b2605716ce38691a2'; // Gundamala Kirankumar (was moeen)
const OLD_EMAILS = ['moeen@aotms.in', 'kiran@aotms.in'];
const APPLY = process.argv.includes('--apply');

const oid = new mongoose.Types.ObjectId(TARGET_ID);

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const collections = (await db.listCollections().toArray()).map((c) => c.name).sort();

  console.log(`Connected to ${db.databaseName}. Mode: ${APPLY ? 'APPLY' : 'DRY RUN'}`);
  console.log('Collections:', collections.join(', '));

  const todoScope = { $or: [{ createdBy: oid }, { assignedTo: oid }, { assignedBy: oid }] };
  const followUpScope = { $or: [{ createdBy: oid }, { assignedTo: oid }, { assignedBy: oid }] };
  const emailsScope = {
    $or: [
      { sender: oid },
      { fromEmail: { $in: OLD_EMAILS } },
      { senderEmail: { $in: OLD_EMAILS } },
    ],
  };
  const inboundScope = { recipientEmail: { $in: OLD_EMAILS }, direction: 'inbound' };
  const scheduleScope = { employee: oid };
  const dailyScope = { employeeId: oid };

  const [todos, followUps, emails, inbound, schedules, dailies] = await Promise.all([
    Todo.find(todoScope).select('title type status scheduledAt createdBy assignedTo assignedBy createdAt').lean(),
    FollowUp.find(followUpScope).select('title type status scheduledAt createdBy assignedTo assignedBy createdAt').lean(),
    EmailLog.find(emailsScope).select('subject fromEmail recipientEmail direction status createdAt sender').lean(),
    EmailLog.find(inboundScope).select('subject fromEmail recipientEmail direction status createdAt').lean(),
    EmployeeDailyActivitySchedule.find(scheduleScope).lean(),
    DailyActivity.find(dailyScope).select('activityDate status department createdAt').lean(),
  ]);

  console.log('\n================ SCOPE ================');
  console.log(`Todos (createdBy/assignedTo/assignedBy = him): ${todos.length}`);
  const byCreatedBy = todos.filter((t) => String(t.createdBy) === TARGET_ID);
  const byAssignedTo = todos.filter((t) => String(t.assignedTo) === TARGET_ID);
  const byAssignedBy = todos.filter((t) => String(t.assignedBy) === TARGET_ID);
  const assignedToByOthers = byAssignedTo.filter((t) => String(t.createdBy) !== TARGET_ID && String(t.assignedBy) !== TARGET_ID);
  console.log(`   createdBy him     : ${byCreatedBy.length}`);
  console.log(`   assignedTo him    : ${byAssignedTo.length}`);
  console.log(`   assignedBy him    : ${byAssignedBy.length}`);
  console.log(`   assigned to him by SOMEONE ELSE (not his own records): ${assignedToByOthers.length}`);
  console.log(`FollowUp tasks (call follow-ups / todos / tasks): ${followUps.length}`);

  console.log(`\nEmails he sent / from his address: ${emails.length}`);
  console.log(`Emails addressed TO his address (inbound): ${inbound.length}`);
  console.log(`Activity Schedule documents (employee = him): ${schedules.length}`);
  console.log(`Daily Activity reports (employeeId = him): ${dailies.length}`);

  const show = (label, rows, map) => {
    if (!rows.length) return;
    console.log(`\n--- ${label} (first 15 of ${rows.length}) ---`);
    rows.slice(0, 15).forEach((r) => console.log('  ' + map(r)));
  };

  show('TODOS', todos, (t) =>
    `${t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : '-'} | ${t.status} | ${(t.title || t.note || t.type || '').slice(0, 70)} | created=${String(t.createdBy)} to=${String(t.assignedTo)} by=${String(t.assignedBy)}`
  );
  show('EMAILS SENT', emails, (e) =>
    `${e.createdAt ? new Date(e.createdAt).toISOString().slice(0, 10) : '-'} | ${e.direction} | ${e.fromEmail} -> ${e.recipientEmail} | ${(e.subject || '').slice(0, 60)}`
  );
  show('EMAILS RECEIVED', inbound, (e) =>
    `${e.createdAt ? new Date(e.createdAt).toISOString().slice(0, 10) : '-'} | ${e.fromEmail} -> ${e.recipientEmail} | ${(e.subject || '').slice(0, 60)}`
  );
  show('ACTIVITY SCHEDULE', schedules, (s) =>
    `created=${s.createdAt ? new Date(s.createdAt).toISOString().slice(0, 10) : '-'} status=${s.publishStatus} createdBy=${String(s.createdBy)} login=${s.workingHours?.loginTime || ''} logout=${s.workingHours?.logoutTime || ''}`
  );
  show('DAILY ACTIVITY REPORTS', dailies, (d) =>
    `${d.activityDate} | ${d.status} | ${d.department}`
  );

  const total = todos.length + followUps.length + emails.length + schedules.length + dailies.length;
  console.log(`\n================ TOTAL TO DELETE: ${total} ================`);

  if (!APPLY) {
    console.log('DRY RUN — nothing deleted. Re-run with --apply to remove the records above.');
    await mongoose.disconnect();
    return;
  }

  // Safety net: keep a restore-able snapshot of every document about to be removed.
  const backupFile = path.join(__dirname, `../backups/kiran_legacy_purge_${Date.now()}.json`);
  fs.writeFileSync(backupFile, JSON.stringify({ todos, followUps, emails, schedules, dailies }, null, 2));
  console.log(`Backup written: ${path.relative(process.cwd(), backupFile)}`);

  const [todoRes, followUpRes, emailRes, scheduleRes, dailyRes] = await Promise.all([
    Todo.deleteMany(todoScope),
    FollowUp.deleteMany(followUpScope),
    EmailLog.deleteMany(emailsScope),
    EmployeeDailyActivitySchedule.deleteMany(scheduleScope),
    DailyActivity.deleteMany(dailyScope),
  ]);

  console.log('\n--- Deleted ---');
  console.log(`todos                 : ${todoRes.deletedCount}`);
  console.log(`followups             : ${followUpRes.deletedCount}`);
  console.log(`emaillogs             : ${emailRes.deletedCount}`);
  console.log(`employeedailyactivityschedules: ${scheduleRes.deletedCount}`);
  console.log(`dailyactivities       : ${dailyRes.deletedCount}`);

  const remaining = await Promise.all([
    Todo.countDocuments(todoScope),
    FollowUp.countDocuments(followUpScope),
    EmailLog.countDocuments(emailsScope),
    EmployeeDailyActivitySchedule.countDocuments(scheduleScope),
    DailyActivity.countDocuments(dailyScope),
  ]);
  console.log(`Remaining after delete: todos=${remaining[0]} followups=${remaining[1]} emails=${remaining[2]} schedules=${remaining[3]} dailies=${remaining[4]}`);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('FAILED:', err.message);
  try { await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});
