// Read-only inspection of a single account: node scripts/inspect_user_account.js moeen
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/database/models/User');

async function main() {
  const needle = process.argv[2];
  if (!needle) {
    console.log('Usage: node scripts/inspect_user_account.js <name|email|phone|employeeId>');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const re = new RegExp(needle, 'i');
  const users = await User.find({
    $or: [{ name: re }, { email: re }, { phone: re }, { employeeId: re }]
  }).lean();

  if (!users.length) {
    console.log(`No user matching "${needle}".`);
  }

  for (const user of users) {
    delete user.password;
    console.log('\n=== User document ===');
    console.log(JSON.stringify(user, null, 2));
  }

  // Which collections actually hold data for this account
  const collections = await mongoose.connection.db.listCollections().toArray();
  const names = collections.map(c => c.name).sort();
  console.log('\n=== Collections ===');
  console.log(names.join('\n'));

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Error:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
