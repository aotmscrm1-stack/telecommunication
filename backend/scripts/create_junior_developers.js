// Creates four Junior Developer accounts in the Development department.
// Dry run: node scripts/create_junior_developers.js
// Apply:   node scripts/create_junior_developers.js --apply
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/database/models/User');

const APPLY = process.argv.includes('--apply');
const PASSWORD = 'Aotms@2026';
const ADMIN_ID = '6ab9f622dab3a1da6ab7f9ca'; // Ameen Sayyed
const EMAILS = ['karthik@aotms.in', 'nayeem@aotms.in', 'varma@aotms.in', 'praveen@aotms.in'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const ADDRESSES = [
  'Hyderabad, Telangana, 500001',
  'Vijayawada, Andhra Pradesh, 520010',
  'Guntur, Andhra Pradesh, 522001',
  'Visakhapatnam, Andhra Pradesh, 530001'
];

// Seeded PRNG so the dry run and the real run generate the same dummy values.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected. Mode: ${APPLY ? 'APPLY' : 'DRY RUN'}`);

  const existing = await User.find({ email: { $in: EMAILS } }).select('email name').lean();
  if (existing.length) {
    console.log('ABORT - these emails already exist:');
    existing.forEach(u => console.log(`  ${u.email} (${u.name})`));
    await mongoose.disconnect();
    return;
  }

  const all = await User.find({}).select('employeeId phone').lean();
  const usedPhones = new Set(all.map(u => String(u.phone || '')));
  const seqs = all
    .map(u => /^AOTMS-(\d+)$/.exec(String(u.employeeId || '')))
    .filter(Boolean)
    .map(m => Number(m[1]));
  let nextSeq = (seqs.length ? Math.max(...seqs) : 0) + 1;

  const rand = mulberry32(20261208);
  const plan = [];

  for (const email of EMAILS) {
    let phone;
    do {
      phone = `9${String(Math.floor(rand() * 900000000) + 100000000)}`;
    } while (usedPhones.has(phone));
    usedPhones.add(phone);

    const local = email.split('@')[0];
    const display = local.charAt(0).toUpperCase() + local.slice(1);

    plan.push({
      name: display,
      firstName: display,
      lastName: '',
      email,
      password: PASSWORD,
      role: 'employee',
      employeeId: `AOTMS-${nextSeq++}`,
      phone,
      bloodGroup: BLOOD_GROUPS[Math.floor(rand() * BLOOD_GROUPS.length)],
      address: ADDRESSES[Math.floor(rand() * ADDRESSES.length)],
      department: 'Development',
      designation: 'Junior Software Developer',
      displayName: 'Junior Developer',
      avatar: '',
      officeLocation: '',
      isHead: false,
      isActive: true,
      approvalStatus: 'accepted',
      approvedBy: ADMIN_ID,
      approvedAt: new Date(),
      joiningDate: new Date()
    });
  }

  console.log('\n--- Plan ---');
  plan.forEach(p => console.log(JSON.stringify({
    name: p.name,
    email: p.email,
    employeeId: p.employeeId,
    phone: p.phone,
    bloodGroup: p.bloodGroup,
    address: p.address,
    department: p.department,
    designation: p.designation
  })));

  if (!APPLY) {
    console.log('\nDry run only. Re-run with --apply to create.');
    await mongoose.disconnect();
    return;
  }

  console.log('\n--- Created ---');
  for (const data of plan) {
    const user = await User.create(data);
    const ok = await user.comparePassword(PASSWORD);
    console.log(JSON.stringify({
      _id: user._id,
      name: user.name,
      email: user.email,
      employeeId: user.employeeId,
      phone: user.phone,
      bloodGroup: user.bloodGroup,
      address: user.address,
      department: user.department,
      designation: user.designation,
      passwordCheck: ok ? 'PASSED' : 'FAILED'
    }));
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Error:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
