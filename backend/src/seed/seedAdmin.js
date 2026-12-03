const dns = require('dns');
const path = require('path');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const User = require('../models/User');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const SALT_ROUNDS = 10;

async function seedAdmin() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/rideroute';
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@rideroute.in').trim().toLowerCase();
  const adminName = (process.env.ADMIN_NAME || 'RideRoute Admin').trim();
  const adminPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'Admin@123456');

  if (!adminPassword) {
    console.error('ADMIN_PASSWORD must be set in environment variables in production.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log('MongoDB connected for admin seeding');

  const passwordHash = await bcrypt.hash(adminPassword, SALT_ROUNDS);
  let admin = await User.findOne({ email: adminEmail });

  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    console.log(`Created admin account: ${admin.email}`);
  } else {
    admin.name = adminName;
    admin.role = 'admin';
    admin.isActive = true;
    admin.passwordHash = passwordHash;
    await admin.save();
    console.log(`Updated existing admin account: ${admin.email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error('Admin seed failed:', err.message);
  process.exit(1);
});
