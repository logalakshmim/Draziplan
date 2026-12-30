import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Worker from '../models/Worker.js';
import Measurement from '../models/Measurement.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import ShopSettings from '../models/ShopSettings.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { predictOrderSchedule } from '../services/schedulingService.js';

export async function seedDatabaseIfEmpty() {
  if (env.nodeEnv === 'production') {
    throw new Error('Demo seeding is disabled in production. Use npm run seed:admin to create the initial admin.');
  }

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  console.log('Seeding DarziPlan initial demo data...');
  await ShopSettings.getSettings();

  // 1. Create Admin, Worker, and Customer User Accounts
  const adminUser = await User.create({
    name: 'Karthik Rajan (Owner)',
    email: 'admin@darziplan.com',
    phone: '9876543210',
    password: 'password123',
    role: 'admin',
  });

  const workerUser1 = await User.create({
    name: 'Murugan Master',
    email: 'worker@darziplan.com',
    phone: '9876500001',
    password: 'password123',
    role: 'worker',
  });

  const workerUser2 = await User.create({
    name: 'Lakshmi Devi',
    email: 'lakshmi@darziplan.com',
    phone: '9876500002',
    password: 'password123',
    role: 'worker',
  });

  const customerUser1 = await User.create({
    name: 'Arun Kumar',
    email: 'customer@darziplan.com',
    phone: '9840011223',
    password: 'password123',
    role: 'customer',
  });

  // 2. Create Workers
  const worker1 = await Worker.create({
    user: workerUser1._id,
    name: 'Murugan Master',
    phone: '9876500001',
    email: 'worker@darziplan.com',
    specialty: 'Shirt',
    dailyWorkingHours: 8,
    workingDays: [1, 2, 3, 4, 5, 6],
    experienceYears: 12,
    isAvailable: true,
  });

  const worker2 = await Worker.create({
    user: workerUser2._id,
    name: 'Lakshmi Devi',
    phone: '9876500002',
    email: 'lakshmi@darziplan.com',
    specialty: 'Blouse',
    dailyWorkingHours: 8,
    workingDays: [1, 2, 3, 4, 5, 6],
    experienceYears: 9,
    isAvailable: true,
  });

  // 3. Create Customers
  const cust1 = await Customer.create({
    user: customerUser1._id,
    name: 'Arun Kumar',
    phone: '9840011223',
    email: 'customer@darziplan.com',
    address: '14 Gandhi Nagar, Chennai',
    notes: 'Prefers slim-fit office shirts',
    createdBy: adminUser._id,
  });

  const cust2 = await Customer.create({
    name: 'Priya Sundaram',
    phone: '9840022334',
    email: 'priya@example.com',
    address: '22 Anna Salai, Madurai',
    notes: 'Bridal blouse customer',
    createdBy: adminUser._id,
  });

  // 4. Create Measurements
  const m1 = await Measurement.create({
    customer: cust1._id,
    dressType: 'Shirt',
    label: 'Office Formal Shirt',
    unit: 'inches',
    values: { length: 28.5, chest: 40, waist: 35, shoulder: 17.5, sleeveLength: 24.5, neck: 15.5 },
    notes: 'French cuff preferred',
    takenBy: adminUser._id,
  });

  const m2 = await Measurement.create({
    customer: cust2._id,
    dressType: 'Blouse',
    label: 'Silk Saree Designer Blouse',
    unit: 'inches',
    values: { length: 14.5, chest: 36, waist: 30, shoulder: 14.5, sleeveLength: 9, armhole: 16, frontNeck: 7, backNeck: 9.5 },
    notes: 'Padded lining with back hook',
    takenBy: adminUser._id,
  });

  // 5. Create Orders with Smart Scheduling
  const sched1 = await predictOrderSchedule({
    dressType: 'Shirt',
    quantity: 2,
    workerId: worker1._id,
  });

  const order1 = await Order.create({
    orderNumber: 'DZ-2026-0001',
    customer: cust1._id,
    worker: worker1._id,
    measurement: m1._id,
    dressType: 'Shirt',
    quantity: 2,
    pricePerItem: 550,
    totalAmount: 1100,
    paidAmount: 500,
    remainingBalance: 600,
    paymentStatus: 'Partial',
    status: 'Stitching',
    estimatedHours: sched1.estimatedHours,
    expectedCompletionDate: sched1.expectedCompletionDate,
    schedulingExplanation: sched1.schedulingExplanation,
    schedulingMeta: sched1.schedulingMeta,
    pickupOnly: true,
    notes: 'Blue cotton & white linen shirts',
    statusHistory: [
      { status: 'Order Received', updatedBy: adminUser._id, note: 'Order created' },
      { status: 'Cutting', updatedBy: workerUser1._id, note: 'Fabric cut' },
      { status: 'Stitching', updatedBy: workerUser1._id, note: 'Collar stitching in progress' },
    ],
  });

  await Payment.create({
    order: order1._id,
    customer: cust1._id,
    amount: 500,
    paymentType: 'Advance',
    paymentMethod: 'UPI',
    notes: 'Advance paid at order booking',
    recordedBy: adminUser._id,
  });

  const sched2 = await predictOrderSchedule({
    dressType: 'Blouse',
    quantity: 1,
    workerId: worker2._id,
  });

  const order2 = await Order.create({
    orderNumber: 'DZ-2026-0002',
    customer: cust2._id,
    worker: worker2._id,
    measurement: m2._id,
    dressType: 'Blouse',
    quantity: 1,
    pricePerItem: 1200,
    totalAmount: 1200,
    paidAmount: 1200,
    remainingBalance: 0,
    paymentStatus: 'Paid',
    status: 'Ready',
    readyAt: new Date(),
    estimatedHours: sched2.estimatedHours,
    expectedCompletionDate: sched2.expectedCompletionDate,
    schedulingExplanation: sched2.schedulingExplanation,
    schedulingMeta: sched2.schedulingMeta,
    pickupOnly: true,
    notes: 'Kanchipuram wedding blouse - ready for shop pickup',
    statusHistory: [
      { status: 'Order Received', updatedBy: adminUser._id, note: 'Order created' },
      { status: 'Ready', updatedBy: workerUser2._id, note: 'Completed and ironed' },
    ],
  });

  await Payment.create({
    order: order2._id,
    customer: cust2._id,
    amount: 1200,
    paymentType: 'Final',
    paymentMethod: 'Cash',
    notes: 'Full payment',
    recordedBy: adminUser._id,
  });

  console.log('Seed completed! Demo accounts:');
  console.log('  Admin:    admin@darziplan.com / password123');
  console.log('  Worker:   worker@darziplan.com / password123');
  console.log('  Customer: customer@darziplan.com / password123');
}

// Allow direct CLI execution: `node src/scripts/seed.js`
if (process.argv[1]?.endsWith('seed.js')) {
  connectDatabase()
    .then(() => seedDatabaseIfEmpty())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
