import { z } from 'zod';
import Worker from '../models/Worker.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getRemainingOrderHours,
  recalculatePendingSchedules,
} from '../services/schedulingService.js';

export const workerSchema = z.object({
  name: z.string().trim().min(2, 'Worker name is required'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  email: z.string().trim().email('A valid email is required for the worker login'),
  specialty: z
    .enum(['All', 'Shirt', 'Pant', 'Blouse', 'Kurta', 'Salwar', 'Other'])
    .optional()
    .default('All'),
  dailyWorkingHours: z.coerce.number().min(1).max(16).optional().default(8),
  workingDays: z.array(z.number().min(0).max(6)).optional().default([1, 2, 3, 4, 5, 6]),
  experienceYears: z.coerce.number().min(0).optional().default(1),
  isAvailable: z.boolean().optional().default(true),
  password: z.string().min(8, 'Worker password must be at least 8 characters'),
});

/**
 * @desc    Get all workers with live workload & assigned order counts
 * @route   GET /api/workers
 * @access  Admin
 */
export const getWorkers = asyncHandler(async (_req, res) => {
  const workers = await Worker.find().sort({ createdAt: -1 }).lean();
  const activeOrders = await Order.find({
    status: { $nin: ['Ready', 'Collected'] },
    worker: { $ne: null },
  }).lean();

  const workloadMap = new Map();
  for (const order of activeOrders) {
    const key = order.worker.toString();
    const existing = workloadMap.get(key) || { activeTasks: 0, pendingHours: 0 };
    existing.activeTasks += 1;
    existing.pendingHours = Number((existing.pendingHours + getRemainingOrderHours(order)).toFixed(2));
    workloadMap.set(key, existing);
  }

  const enriched = workers.map((worker) => {
    const load = workloadMap.get(worker._id.toString()) || { activeTasks: 0, pendingHours: 0 };
    const dailyCap = worker.dailyWorkingHours || 8;
    return {
      ...worker,
      activeTasks: load.activeTasks,
      pendingHours: load.pendingHours,
      estimatedQueueDays: Number((load.pendingHours / dailyCap).toFixed(1)),
    };
  });

  res.status(200).json({
    success: true,
    count: enriched.length,
    workers: enriched,
  });
});

/**
 * @desc    Worker-wise performance summaries and order records
 * @route   GET /api/workers/records
 * @access  Admin
 */
export const getWorkerRecords = asyncHandler(async (req, res) => {
  const { workerId, status, customer, from, to } = req.query;
  const filter = { worker: { $ne: null } };

  if (workerId) filter.worker = workerId;
  if (status) filter.status = status;
  if (from || to) {
    filter.orderDate = {};
    if (from) {
      filter.orderDate.$gte = new Date(from);
      filter.orderDate.$gte.setHours(0, 0, 0, 0);
    }
    if (to) {
      filter.orderDate.$lte = new Date(to);
      filter.orderDate.$lte.setHours(23, 59, 59, 999);
    }
  }

  const [workers, fetchedOrders] = await Promise.all([
    Worker.find(workerId ? { _id: workerId } : {}).sort({ name: 1 }).lean(),
    Order.find(filter)
      .populate('worker', 'name phone specialty')
      .populate('customer', 'name phone email')
      .sort({ orderDate: -1 }),
  ]);
  let orders = fetchedOrders;

  if (customer) {
    const needle = customer.toLowerCase();
    orders = orders.filter((order) =>
      `${order.customer?.name || ''} ${order.customer?.phone || ''}`
        .toLowerCase()
        .includes(needle)
    );
  }

  const paymentTotals = await Payment.find({
    order: { $in: orders.map((order) => order._id) },
  }).select('order amount paymentType').lean();
  const totalsByOrder = new Map();
  for (const payment of paymentTotals) {
    const key = payment.order.toString();
    const totals = totalsByOrder.get(key) || {
      advanceAmount: 0,
      additionalPayments: 0,
      totalPaid: 0,
    };
    const amount = Number(payment.amount || 0);
    totals.totalPaid += amount;
    if (payment.paymentType === 'Advance') {
      totals.advanceAmount += amount;
    } else {
      totals.additionalPayments += amount;
    }
    totalsByOrder.set(key, totals);
  }
  orders = orders.map((order) => {
    const record = order.toObject();
    const totals = totalsByOrder.get(order._id.toString()) || {};
    record.advanceAmount = Number((totals.advanceAmount || 0).toFixed(2));
    record.additionalPayments = Number((totals.additionalPayments || 0).toFixed(2));
    record.totalPaid = Number((totals.totalPaid || 0).toFixed(2));
    return record;
  });

  const workerMap = new Map(workers.map((worker) => [
    worker._id.toString(),
    {
      worker,
      totalAssignedOrders: 0,
      completedOrders: 0,
      pendingOrders: 0,
      activeTasks: 0,
      totalWorkHours: 0,
      customers: new Set(),
      orders: [],
    },
  ]));
  for (const order of orders) {
    if (!order.worker) continue;
    const key = order.worker._id.toString();
    const record = workerMap.get(key);
    if (!record) continue;
    record.totalAssignedOrders += 1;
    record.totalWorkHours += Number(order.estimatedHours || 0);
    if (order.customer?._id) record.customers.add(order.customer._id.toString());
    if (['Ready', 'Collected'].includes(order.status)) record.completedOrders += 1;
    else record.pendingOrders += 1;
    if (!['Ready', 'Collected'].includes(order.status)) record.activeTasks += 1;
    record.orders.push(order);
    workerMap.set(key, record);
  }

  const records = Array.from(workerMap.values()).map((record) => ({
    worker: record.worker,
    totalAssignedOrders: record.totalAssignedOrders,
    completedOrders: record.completedOrders,
    pendingOrders: record.pendingOrders,
    currentActiveTasks: record.activeTasks,
    totalWorkHours: Number(record.totalWorkHours.toFixed(2)),
    customersHandled: record.customers.size,
    orders: record.orders,
  }));

  res.status(200).json({
    success: true,
    count: records.length,
    records,
  });
});

/**
 * @desc    Create a new worker (and optionally a login User account)
 * @route   POST /api/workers
 * @access  Admin
 */
export const createWorker = asyncHandler(async (req, res) => {
  const {
    name,
    phone,
    email,
    specialty,
    dailyWorkingHours,
    workingDays,
    experienceYears,
    isAvailable,
    password,
  } = req.body;

  const [existingUser, existingWorker] = await Promise.all([
    User.findOne({ email }),
    Worker.findOne({ $or: [{ email }, { phone }] }),
  ]);
  if (existingUser || existingWorker) {
    throw new ApiError(409, 'A worker login or profile already exists with this email or phone.');
  }

  const user = await User.create({ name, email, phone, password, role: 'worker' });
  let worker;
  try {
    worker = await Worker.create({
      user: user._id,
      name,
      phone,
      email,
      specialty,
      dailyWorkingHours,
      workingDays,
      experienceYears,
      isAvailable,
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }

  res.status(201).json({
    success: true,
    message: 'Worker added successfully.',
    worker,
  });
});

/**
 * @desc    Update worker profile and recalculate active schedules
 * @route   PUT /api/workers/:id
 * @access  Admin
 */
export const updateWorker = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const {
    name,
    phone,
    email,
    specialty,
    dailyWorkingHours,
    workingDays,
    experienceYears,
    isAvailable,
  } = req.body;

  worker.name = name ?? worker.name;
  worker.phone = phone ?? worker.phone;
  worker.email = email ?? worker.email;
  worker.specialty = specialty ?? worker.specialty;
  worker.dailyWorkingHours = dailyWorkingHours ?? worker.dailyWorkingHours;
  worker.workingDays = workingDays ?? worker.workingDays;
  worker.experienceYears = experienceYears ?? worker.experienceYears;
  if (typeof isAvailable === 'boolean') {
    worker.isAvailable = isAvailable;
  }

  await worker.save();
  await recalculatePendingSchedules();

  res.status(200).json({
    success: true,
    message: 'Worker updated and active schedules recalculated.',
    worker,
  });
});

/**
 * @desc    Delete a worker
 * @route   DELETE /api/workers/:id
 * @access  Admin
 */
export const deleteWorker = asyncHandler(async (req, res) => {
  const worker = await Worker.findById(req.params.id);
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const activeTasks = await Order.countDocuments({
    worker: worker._id,
    status: { $nin: ['Ready', 'Collected'] },
  });

  if (activeTasks > 0) {
    throw new ApiError(
      400,
      'Cannot delete worker with active assigned orders. Reassign those orders first.'
    );
  }

  await worker.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Worker removed successfully.',
  });
});
