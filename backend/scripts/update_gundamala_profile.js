// Updates the profile + login details of one account, identified by its stable _id.
// Dry run: node scripts/update_gundamala_profile.js
// Apply:   node scripts/update_gundamala_profile.js --apply
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/database/models/User');

const TARGET_ID = '6abe233b2605716ce38691a2';
const APPLY = process.argv.includes('--apply');

const PATCH = {
  name: 'Gundamala Kirankumar',
  firstName: 'Gundamala',
  lastName: 'Kirankumar',
  email: 'kiran@aotms.in',
  phone: '7993049493',
  bloodGroup: 'B+',
  address: 'Pinapaka village, G.konduru mandal, 521228, A.P',
  avatar: ''
};

const NEW_PASSWORD = 'Aotms@2026';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected. Mode: ${APPLY ? 'APPLY' : 'DRY RUN'}`);

  const user = await User.findById(TARGET_ID);
  if (!user) {
    console.log(`No user found with _id ${TARGET_ID}`);
    await mongoose.disconnect();
    return;
  }

  const clash = await User.findOne({ email: PATCH.email, _id: { $ne: user._id } });
  if (clash) {
    console.log(`ABORT: ${PATCH.email} already belongs to ${clash.name} (${clash._id})`);
    await mongoose.disconnect();
    return;
  }

  console.log('\n--- Before ---');
  console.log(JSON.stringify({
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    bloodGroup: user.bloodGroup,
    address: user.address,
    avatar: user.avatar,
    smtpUser: user.smtpConfig?.user,
    smtpFrom: user.smtpConfig?.fromEmail
  }, null, 2));

  if (APPLY) {
    Object.assign(user, PATCH);
    user.password = NEW_PASSWORD;
    // The login mailbox drives the Email CRM sender, keep both in sync.
    if (user.smtpConfig) {
      user.smtpConfig.user = PATCH.email;
      user.smtpConfig.fromEmail = PATCH.email;
    }
    await user.save();

    const passwordOk = await user.comparePassword(NEW_PASSWORD);
    const saved = await User.findById(user._id).lean();
    delete saved.password;

    console.log('\n--- After ---');
    console.log(JSON.stringify({
      _id: saved._id,
      name: saved.name,
      email: saved.email,
      phone: saved.phone,
      bloodGroup: saved.bloodGroup,
      address: saved.address,
      avatar: saved.avatar,
      department: saved.department,
      designation: saved.designation,
      smtpUser: saved.smtpConfig?.user,
      smtpFrom: saved.smtpConfig?.fromEmail,
      smtpConfigured: saved.smtpConfig?.isConfigured
    }, null, 2));
    console.log('Password verification:', passwordOk ? 'PASSED' : 'FAILED');
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Error:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
