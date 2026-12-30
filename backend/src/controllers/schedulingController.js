import Order from '../models/Order.js';
import Worker from '../models/Worker.js';
import ShopSettings from '../models/ShopSettings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  calculateEstimatedHours,
  getRemainingOrderHours,
  predictOrderSchedule,
  recalculatePendingSchedules,
} from '../services/schedulingService.js';

/**
 * @desc    Preview predicted completion date & explanation before creating an order
 * @route   POST /api/scheduling/preview
 * @access  Admin
 */
export const previewSchedule = asyncHandler(async (req, res) => {
  const {
    dressType = 'Shirt',
    quantity = 1,
    workerId = null,
    orderDate,
    priority = 'Normal',
    customEstimatedHours = null,
    dressItems,
  } = req.body;

  let resolvedEstimatedHours = customEstimatedHours ? Number(customEstimatedHours) : null;
  if (Array.isArray(dressItems) && dressItems.length > 0) {
    const settings = await ShopSettings.getSettings();
    resolvedEstimatedHours = dressItems.reduce(
      (sum, item) => sum + calculateEstimatedHours(item.dressType, item.quantity, settings),
      0
    );
  }
  const prediction = await predictOrderSchedule({
    dressType: dressItems?.[0]?.dressType || dressType,
    quantity: dressItems?.reduce((sum, item) => sum + Number(item.quantity || 1), 0) || Number(quantity),
    workerId: workerId || null,
    orderDate: orderDate ? new Date(orderDate) : new Date(),
    priority,
    customEstimatedHours: resolvedEstimatedHours,
  });

  res.status(200).json({
    success: true,
    prediction,
  });
});

/**
 * @desc    Get full Smart Scheduling overview (worker workload, shop queue, upcoming dates)
 * @route   GET /api/scheduling/overview
 * @access  Admin
 */
export const getSchedulingOverview = asyncHandler(async (_req, res) => {
  const [settings, workers, pendingOrders] = await Promise.all([
    ShopSettings.getSettings(),
    Worker.find().lean(),
    Order.find({ status: { $nin: ['Ready', 'Collected'] } })
      .populate('customer', 'name phone')
      .populate('worker', 'name specialty dailyWorkingHours')
      .sort({ expectedCompletionDate: 1 })
      .lean(),
  ]);

  const workerWorkload = workers.map((worker) => {
    const assigned = pendingOrders.filter(
      (o) => o.worker && o.worker._id.toString() === worker._id.toString()
    );
    const queuedHours = Number(
      assigned.reduce((sum, o) => sum + getRemainingOrderHours(o), 0).toFixed(2)
    );
    const dailyCap = worker.dailyWorkingHours || settings.dailyWorkingHours || 8;
    return {
      _id: worker._id,
      name: worker.name,
      specialty: worker.specialty,
      isAvailable: worker.isAvailable,
      dailyWorkingHours: dailyCap,
      activeOrderCount: assigned.length,
      queuedHours,
      estimatedDaysToClear: Number((queuedHours / dailyCap).toFixed(1)),
      utilizationPercent: Math.min(100, Math.round((queuedHours / (dailyCap * 5)) * 100)),
    };
  });

  const totalPendingHours = Number(
    pendingOrders.reduce((sum, o) => sum + getRemainingOrderHours(o), 0).toFixed(2)
  );

  res.status(200).json({
    success: true,
    settings,
    totalPendingOrders: pendingOrders.length,
    totalPendingHours,
    workerWorkload,
    pendingOrders,
  });
});

/**
 * @desc    Manually trigger recalculation of all pending order completion dates
 * @route   POST /api/scheduling/recalculate
 * @access  Admin
 */
export const recalculateAllSchedules = asyncHandler(async (_req, res) => {
  const updatedOrders = await recalculatePendingSchedules();

  res.status(200).json({
    success: true,
    message: `Recalculated schedules for ${updatedOrders.length} active order(s).`,
    count: updatedOrders.length,
    orders: updatedOrders,
  });
});
