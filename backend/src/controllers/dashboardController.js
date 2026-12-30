import Order, { ORDER_STATUSES } from '../models/Order.js';
import Customer from '../models/Customer.js';
import Worker from '../models/Worker.js';
import Payment from '../models/Payment.js';
import Measurement from '../models/Measurement.js';
import ShopSettings from '../models/ShopSettings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRemainingOrderHours } from '../services/schedulingService.js';

/**
 * @desc    Admin SaaS Dashboard analytics, charts, workload & upcoming completion dates
 * @route   GET /api/dashboard/admin
 * @access  Admin
 */
export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalCustomers,
    totalWorkers,
    allOrders,
    allPayments,
    workers,
    settings,
  ] = await Promise.all([
    Customer.countDocuments(),
    Worker.countDocuments(),
    Order.find()
      .populate('customer', 'name phone')
      .populate('worker', 'name specialty dailyWorkingHours')
      .sort({ createdAt: -1 })
      .lean(),
    Payment.find().sort({ paymentDate: 1 }).lean(),
    Worker.find().lean(),
    ShopSettings.getSettings(),
  ]);

  const pendingOrders = allOrders.filter((o) => !['Ready', 'Collected'].includes(o.status));
  const readyOrders = allOrders.filter((o) => o.status === 'Ready');
  const completedOrders = allOrders.filter((o) => ['Ready', 'Collected'].includes(o.status));

  const totalRevenue = Number(
    allOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0).toFixed(2)
  );
  const collectedAmount = Number(
    allPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0).toFixed(2)
  );
  const totalBilled = Number(
    allOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0).toFixed(2)
  );
  const pendingBalance = Number(
    allOrders.reduce((sum, o) => sum + Number(o.remainingBalance || 0), 0).toFixed(2)
  );

  // Order status breakdown for chart
  const statusCounts = ORDER_STATUSES.map((status) => ({
    status,
    count: allOrders.filter((o) => o.status === status).length,
  }));

  // Monthly revenue chart (last 6 months)
  const monthlyMap = new Map();
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    monthlyMap.set(key, { key, label, collected: 0, billed: 0 });
  }

  for (const p of allPayments) {
    const d = new Date(p.paymentDate || p.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyMap.has(key)) {
      monthlyMap.get(key).collected += Number(p.amount || 0);
    }
  }
  for (const o of allOrders) {
    const d = new Date(o.orderDate || o.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyMap.has(key)) {
      monthlyMap.get(key).billed += Number(o.totalAmount || 0);
    }
  }

  // Worker workload breakdown
  const workerWorkload = workers.map((w) => {
    const assignedPending = pendingOrders.filter(
      (o) => o.worker && o.worker._id.toString() === w._id.toString()
    );
    const queuedHours = Number(
      assignedPending.reduce((s, o) => s + getRemainingOrderHours(o), 0).toFixed(1)
    );
    const dailyHours = w.dailyWorkingHours || settings.dailyWorkingHours || 8;
    return {
      _id: w._id,
      name: w.name,
      specialty: w.specialty,
      isAvailable: w.isAvailable,
      activeTasks: assignedPending.length,
      queuedHours,
      dailyWorkingHours: dailyHours,
      loadPercent: Math.min(100, Math.round((queuedHours / (dailyHours * 5)) * 100)),
    };
  });

  // Upcoming completion dates (sorted earliest first)
  const upcomingCompletions = [...pendingOrders]
    .sort((a, b) => new Date(a.expectedCompletionDate) - new Date(b.expectedCompletionDate))
    .slice(0, 6);

  // Dress type distribution for Reports
  const dressBreakdownMap = {};
  for (const o of allOrders) {
    if (!dressBreakdownMap[o.dressType]) {
      dressBreakdownMap[o.dressType] = { dressType: o.dressType, orders: 0, quantity: 0, revenue: 0 };
    }
    dressBreakdownMap[o.dressType].orders += 1;
    dressBreakdownMap[o.dressType].quantity += Number(o.quantity || 1);
    dressBreakdownMap[o.dressType].revenue += Number(o.totalAmount || 0);
  }

  res.status(200).json({
    success: true,
    stats: {
      totalCustomers,
      totalWorkers,
      totalOrders: allOrders.length,
      pendingOrders: pendingOrders.length,
      readyForPickup: readyOrders.length,
      completedOrders: completedOrders.length,
      totalRevenue,
      collectedAmount,
      totalBilled,
      pendingBalance,
    },
    statusCounts,
    revenueChart: Array.from(monthlyMap.values()),
    recentOrders: allOrders.slice(0, 6),
    pendingOnlineBookings: allOrders
      .filter((order) =>
        order.bookingSource === 'Online' &&
        order.bookingStatus === 'Pending Admin Approval'
      )
      .slice(0, 5),
    workerWorkload,
    upcomingCompletions,
    dressBreakdown: Object.values(dressBreakdownMap),
  });
});

/**
 * @desc    Worker Dashboard summary & assigned tasks
 * @route   GET /api/dashboard/worker
 * @access  Worker
 */
export const getWorkerDashboard = asyncHandler(async (req, res) => {
  const worker = await Worker.findOne({ user: req.user._id });
  if (!worker) {
    return res.status(200).json({
      success: true,
      worker: null,
      stats: { totalAssigned: 0, pendingTasks: 0, completedTasks: 0, pendingHours: 0 },
      tasks: [],
    });
  }

  const tasks = await Order.find({ worker: worker._id })
    .populate('customer', 'name phone')
    .populate('measurement')
    .sort({ expectedCompletionDate: 1 })
    .lean();

  const pendingTasks = tasks.filter((t) => !['Ready', 'Collected'].includes(t.status));
  const completedTasks = tasks.filter((t) => ['Ready', 'Collected'].includes(t.status));
  const activeTasks = tasks.filter((t) =>
    ['Cutting', 'Stitching', 'Finishing'].includes(t.status)
  );
  const pendingHours = Number(
    pendingTasks.reduce((sum, t) => sum + getRemainingOrderHours(t), 0).toFixed(1)
  );

  res.status(200).json({
    success: true,
    worker,
    stats: {
      totalAssigned: tasks.length,
      pendingTasks: pendingTasks.length,
      activeTasks: activeTasks.length,
      completedTasks: completedTasks.length,
      pendingHours,
    },
    tasks,
  });
});

/**
 * @desc    Customer Dashboard summary, orders, measurements & balances
 * @route   GET /api/dashboard/customer
 * @access  Customer
 */
export const getCustomerDashboard = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ user: req.user._id });
  if (!customer) {
    return res.status(200).json({
      success: true,
      customer: null,
      stats: {
        totalOrders: 0,
        activeOrders: 0,
        readyForPickup: 0,
        totalBilled: 0,
        totalPaid: 0,
        remainingBalance: 0,
        measurementCount: 0,
      },
      orders: [],
      measurements: [],
      payments: [],
    });
  }

  const [orders, measurements, payments] = await Promise.all([
    Order.find({ customer: customer._id })
      .populate('worker', 'name specialty')
      .sort({ createdAt: -1 })
      .lean(),
    Measurement.find({ customer: customer._id }).sort({ createdAt: -1 }).lean(),
    Payment.find({ customer: customer._id })
      .populate('order', 'orderNumber dressType')
      .sort({ paymentDate: -1 })
      .lean(),
  ]);

  const activeOrders = orders.filter((o) => !['Ready', 'Collected'].includes(o.status));
  const readyForPickup = orders.filter((o) => o.status === 'Ready');
  const totalBilled = Number(orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0).toFixed(2));
  const totalPaid = Number(orders.reduce((s, o) => s + Number(o.paidAmount || 0), 0).toFixed(2));
  const remainingBalance = Number(
    orders.reduce((s, o) => s + Number(o.remainingBalance || 0), 0).toFixed(2)
  );

  res.status(200).json({
    success: true,
    customer,
    stats: {
      totalOrders: orders.length,
      activeOrders: activeOrders.length,
      readyForPickup: readyForPickup.length,
      totalBilled,
      totalPaid,
      remainingBalance,
      measurementCount: measurements.length,
    },
    orders,
    measurements,
    payments,
  });
});
