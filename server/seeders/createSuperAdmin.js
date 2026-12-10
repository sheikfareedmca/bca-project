/**
 * Secure initial Super Admin creator.
 *
 * Nothing is hardcoded. Run it once after deploying:
 *
 *   npm run create-superadmin --prefix server
 *   npm run create-superadmin --prefix server -- --name="Vikram Rathore" \
 *        --email="owner@yourdomain.in" --password="A-long-strong-password"
 *
 * If no password is supplied a cryptographically strong one is generated and
 * printed exactly once. The Super Admin is created inactive if the email
 * already belongs to another admin account type.
 */
require('dotenv').config();

const crypto = require('crypto');
const mongoose = require('mongoose');
const readline = require('readline');
const connectDB = require('../config/db');
const SuperAdmin = require('../models/SuperAdmin');
const Admin = require('../models/Admin');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

const args = process.argv.slice(2).reduce((acc, item) => {
  const match = item.match(/^--([^=]+)=(.*)$/);
  if (match) acc[match[1]] = match[2];
  return acc;
}, {});

const ask = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

const strongPassword = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  let password = '';
  const bytes = crypto.randomBytes(18);
  for (let index = 0; index < bytes.length; index += 1) {
    password += alphabet[bytes[index] % alphabet.length];
  }
  return password;
};

const run = async () => {
  await connectDB();

  const name = args.name || (await ask('Super admin full name: '));
  const email = (args.email || (await ask('Super admin email: '))).toLowerCase();
  const mobile = args.mobile || (await ask('Mobile number (optional): '));
  let password = args.password;

  if (!name || !email) {
    console.error('Name and email are required.');
    process.exit(1);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    console.error('Enter a valid email address.');
    process.exit(1);
  }

  if (!password) {
    password = strongPassword();
    console.log('\nNo password supplied — generated a strong one:');
    console.log(`  PASSWORD: ${password}`);
    console.log('Store it now; it is shown only once.\n');
  }

  if (password.length < 8) {
    console.error('Super admin password must be at least 8 characters.');
    process.exit(1);
  }

  const clashAdmin = await Admin.findOne({ email });
  const clashUser = await User.findOne({ email });
  if (clashAdmin || clashUser) {
    console.error('This email is already used by an admin or customer account. Use a unique email.');
    process.exit(1);
  }

  let superAdmin = await SuperAdmin.findOne({ email });
  if (superAdmin) {
    if (!args.force) {
      console.error('A super admin with this email already exists. Re-run with --force=true to reset the password.');
      process.exit(1);
    }
    superAdmin.name = name;
    superAdmin.password = password;
    superAdmin.mobile = mobile;
    superAdmin.isActive = true;
    await superAdmin.save();
    console.log(`Super admin password reset for ${email}.`);
  } else {
    superAdmin = await SuperAdmin.create({ name, email, mobile, password, isActive: true });
    console.log(`Super admin created: ${email}`);
  }

  await ActivityLog.create({
    actor: superAdmin._id,
    actorModel: 'SuperAdmin',
    actorName: superAdmin.name,
    role: 'superadmin',
    action: 'SUPERADMIN_PROVISIONED',
    description: `Super admin account provisioned for ${email}.`,
  });

  console.log('Sign in at /superadmin/login with this email and password.');
  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
