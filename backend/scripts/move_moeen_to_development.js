const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/database/models/User');

const APPLY = process.argv.includes('--apply');
const NEW_PASSWORD = 'Aotms@2026';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected. Mode: ${APPLY ? 'APPLY' : 'DRY RUN'}`);

  const users = await User.find({ $or: [{ name: /moeen/i }, { email: /moeen/i }] });
  if (!users.length) {
    console.log('No user matching "moeen" found.');
    await mongoose.disconnect();
    return;
  }

  for (const user of users) {
    console.log('\n--- Before ---');
    console.log(JSON.stringify({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      designation: user.designation,
      displayName: user.displayName,
      employeeId: user.employeeId,
      isActive: user.isActive,
      approvalStatus: user.approvalStatus,
      permissionTemplate: user.permissionTemplate
    }, null, 2));

    if (!APPLY) continue;

    user.department = 'Development';
    user.designation = 'Software Developer';
    user.displayName = 'Software Developer';
    user.password = NEW_PASSWORD;
    await user.save();

    const passwordOk = await user.comparePassword(NEW_PASSWORD);
    const saved = await User.findById(user._id).lean();
    delete saved.password;

    console.log('\n--- After ---');
    console.log(JSON.stringify({
      _id: saved._id,
      name: saved.name,
      email: saved.email,
      role: saved.role,
      department: saved.department,
      designation: saved.designation,
      displayName: saved.displayName,
      employeeId: saved.employeeId
    }, null, 2));
    console.log('Password verification:', passwordOk ? 'PASSED' : 'FAILED');
    console.log(`Credentials -> email: ${saved.email} | password: ${NEW_PASSWORD}`);
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Error:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
