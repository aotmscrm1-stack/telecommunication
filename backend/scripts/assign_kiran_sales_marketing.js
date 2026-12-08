// Creates the "Sales Marketing Department" and moves one account into it.
// Dry run: node scripts/assign_kiran_sales_marketing.js
// Apply:   node scripts/assign_kiran_sales_marketing.js --apply
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/database/models/User');
const Department = require('../src/database/models/Department');

const APPLY = process.argv.includes('--apply');

const DEPT = {
  name: 'Sales Marketing Department',
  code: 'SAL',
  description: 'Sales Pipeline & Marketing Outreach',
  color: '#8b5cf6',
  icon: 'briefcase'
};

const TARGET_EMAIL = 'kiran@aotms.in';
const TARGET_DEPARTMENT = 'Sales Marketing';
const TARGET_DESIGNATION = 'Sales Marketing Executive';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected. Mode: ${APPLY ? 'APPLY' : 'DRY RUN'}`);

  const user = await User.findOne({ email: TARGET_EMAIL });
  if (!user) {
    console.log(`ABORT: no user with email ${TARGET_EMAIL}`);
    await mongoose.disconnect();
    return;
  }

  const dept = await Department.findOne({ name: DEPT.name });

  console.log('\n--- Before ---');
  console.log('department doc:', dept ? JSON.stringify({ _id: dept._id, name: dept.name, code: dept.code }) : 'MISSING');
  console.log('user department:', JSON.stringify({ email: user.email, name: user.name, department: user.department, designation: user.designation }));

  if (APPLY) {
    const savedDept = dept || await Department.create(DEPT);
    if (dept) {
      Object.assign(dept, DEPT);
      await dept.save();
    }

    user.department = TARGET_DEPARTMENT;
    user.designation = TARGET_DESIGNATION;
    user.displayName = TARGET_DESIGNATION;
    await user.save();

    const afterDept = await Department.findOne({ name: DEPT.name }).lean();
    const afterUser = await User.findById(user._id).lean();
    delete afterUser.password;

    console.log('\n--- After ---');
    console.log('department doc:', JSON.stringify({
      _id: afterDept._id,
      name: afterDept.name,
      code: afterDept.code,
      description: afterDept.description,
      color: afterDept.color,
      icon: afterDept.icon
    }, null, 2));
    console.log('user:', JSON.stringify({
      _id: afterUser._id,
      name: afterUser.name,
      email: afterUser.email,
      department: afterUser.department,
      designation: afterUser.designation,
      role: afterUser.role
    }, null, 2));
    console.log('department id stable:', String(savedDept._id) === String(afterDept._id));
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Error:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
