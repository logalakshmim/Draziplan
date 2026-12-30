import User from '../models/User.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';

async function seedInitialAdmin() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const phone = process.env.ADMIN_PHONE?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !phone || !password) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, and ADMIN_PASSWORD before seeding.');
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  }
  if (env.useInMemoryDb) {
    throw new Error('Admin seeding requires a persistent MongoDB connection; disable USE_IN_MEMORY_DB.');
  }

  await connectDatabase();

  const existingUser = await User.findOne({ email });
  if (existingUser && existingUser.role !== 'admin') {
    throw new Error('ADMIN_EMAIL already belongs to a non-admin account.');
  }

  if (existingUser) {
    existingUser.name = name;
    existingUser.phone = phone;
    existingUser.password = password;
    existingUser.isActive = true;
    await existingUser.save();
    console.log(`Admin account ${email} updated.`);
  } else {
    await User.create({ name, email, phone, password, role: 'admin' });
    console.log(`Initial admin account ${email} created.`);
  }
}

seedInitialAdmin()
  .then(() => disconnectDatabase())
  .catch(async (error) => {
    console.error('Admin seed failed:', error.message);
    await disconnectDatabase().catch(() => {});
    process.exitCode = 1;
  });
