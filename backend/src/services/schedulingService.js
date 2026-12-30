import Order from '../models/Order.js';
import Worker from '../models/Worker.js';
import ShopSettings from '../models/ShopSettings.js';

const STATUS_PROGRESS_FACTOR = {
  'Order Received': 1.0,
  Cutting: 0.75,
  Stitching: 0.5,
  Finishing: 0.2,
  Ready: 0,
  Collected: 0,
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Get remaining stitching hours for an existing order based on its status.
 */
export function getRemainingOrderHours(order) {
  const factor = STATUS_PROGRESS_FACTOR[order.status] ?? 1;
  return Number((Number(order.estimatedHours || 0) * factor).toFixed(2));
}

/**
 * Advance a starting date by a given number of working days,
 * skipping days when the shop/worker does not operate.
 */
export function addWorkingDays(startDate, workingDaysNeeded, allowedWeekdays) {
  const validDays =
    Array.isArray(allowedWeekdays) && allowedWeekdays.length > 0
      ? allowedWeekdays
      : [1, 2, 3, 4, 5, 6];

  const cursor = new Date(startDate);
  cursor.setHours(18, 0, 0, 0); // End of shop workday

  let remainingDays = Math.max(1, Math.ceil(workingDaysNeeded));
  let safetyCounter = 0;

  // If today is a working day, today counts as working day #1
  while (remainingDays > 0 && safetyCounter < 365) {
    if (validDays.includes(cursor.getDay())) {
      remainingDays -= 1;
      if (remainingDays === 0) break;
    }
    cursor.setDate(cursor.getDate() + 1);
    safetyCounter += 1;
  }

  return cursor;
}

/**
 * Compute estimated hours for a dress type & quantity from ShopSettings.
 */
export function calculateEstimatedHours(dressType, quantity, settings) {
  const perItemHours = settings?.dressDurations?.[dressType] ?? 3;
  return Number((perItemHours * Math.max(1, Number(quantity || 1))).toFixed(2));
}

function getOrderEstimatedHours(order, settings) {
  if (order.dressItems?.length) {
    return Number(
      order.dressItems
        .reduce(
          (sum, item) => sum + calculateEstimatedHours(item.dressType, item.quantity, settings),
          0
        )
        .toFixed(2)
    );
  }
  return calculateEstimatedHours(order.dressType, order.quantity, settings);
}

/**
 * Core Smart Scheduling Prediction Engine.
 * Calculates realistic expected completion date & human-readable explanation.
 */
export async function predictOrderSchedule({
  dressType,
  quantity = 1,
  workerId = null,
  orderDate = new Date(),
  priority = 'Normal',
  customEstimatedHours = null,
  excludeOrderId = null,
  existingStatus = 'Order Received',
}) {
  const settings = await ShopSettings.getSettings();
  const estimatedHours =
    customEstimatedHours && Number(customEstimatedHours) > 0
      ? Number(customEstimatedHours)
      : calculateEstimatedHours(dressType, quantity, settings);

  // If already Ready or Collected, no remaining queue time
  if (existingStatus === 'Ready' || existingStatus === 'Collected') {
    return {
      estimatedHours,
      expectedCompletionDate: new Date(),
      schedulingExplanation: `Order is already marked as ${existingStatus}. Ready for shop pickup.`,
      schedulingMeta: {
        queuedHoursAhead: 0,
        dailyCapacityHours: settings.dailyWorkingHours,
        workingDaysRequired: 0,
        calculatedAt: new Date(),
      },
    };
  }

  let worker = null;
  if (workerId) {
    worker = await Worker.findById(workerId);
  }

  // Determine daily capacity & working days
  let dailyCapacityHours = settings.dailyWorkingHours || 8;
  let workingDays = settings.workingDays || [1, 2, 3, 4, 5, 6];
  let queueFilter = {
    status: { $nin: ['Ready', 'Collected'] },
    $or: [
      { bookingSource: { $ne: 'Online' } },
      { bookingStatus: 'Accepted' },
    ],
  };

  if (excludeOrderId) {
    queueFilter._id = { $ne: excludeOrderId };
  }

  if (worker) {
    dailyCapacityHours = worker.dailyWorkingHours || settings.dailyWorkingHours || 8;
    workingDays =
      worker.workingDays?.length > 0 ? worker.workingDays : settings.workingDays || [1, 2, 3, 4, 5, 6];
    queueFilter.worker = worker._id;
  } else {
    // Unassigned order uses combined capacity of available workers (or at least 1 shop day)
    const availableWorkers = await Worker.find({ isAvailable: true });
    if (availableWorkers.length > 0) {
      dailyCapacityHours = availableWorkers.reduce(
        (sum, w) => sum + (w.dailyWorkingHours || settings.dailyWorkingHours || 8),
        0
      );
    }
  }

  // Fetch pending orders to measure workload ahead of this order
  const pendingOrders = await Order.find(queueFilter).sort({ orderDate: 1, createdAt: 1 });

  let queuedHoursAhead = 0;
  let ordersAheadCount = 0;

  for (const pending of pendingOrders) {
    const isEarlier = new Date(pending.orderDate) <= new Date(orderDate);
    // Urgent orders only wait behind other Urgent orders or work already started (Cutting/Stitching/Finishing)
    if (priority === 'Urgent') {
      const alreadyInProgress = pending.status !== 'Order Received';
      if (pending.priority === 'Urgent' || alreadyInProgress) {
        queuedHoursAhead += getRemainingOrderHours(pending);
        ordersAheadCount += 1;
      }
    } else if (isEarlier || excludeOrderId === null) {
      queuedHoursAhead += getRemainingOrderHours(pending);
      ordersAheadCount += 1;
    }
  }

  queuedHoursAhead = Number(queuedHoursAhead.toFixed(2));
  const currentRemainingForThisOrder = Number(
    (estimatedHours * (STATUS_PROGRESS_FACTOR[existingStatus] ?? 1)).toFixed(2)
  );
  const totalWorkloadHours = Number((queuedHoursAhead + currentRemainingForThisOrder).toFixed(2));
  const workingDaysRequired = Math.max(1, Math.ceil(totalWorkloadHours / dailyCapacityHours));

  const expectedCompletionDate = addWorkingDays(orderDate, workingDaysRequired, workingDays);
  const workingDayLabels = workingDays.map((d) => DAY_NAMES[d]).join(', ');
  const formattedDate = expectedCompletionDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const scopeLabel = worker ? `Worker ${worker.name}` : 'Shop queue';
  const priorityNote = priority === 'Urgent' ? ' [Urgent priority applied]' : '';
  const schedulingExplanation =
    `${scopeLabel}: ${queuedHoursAhead} hrs queued across ${ordersAheadCount} pending order(s) + ` +
    `${currentRemainingForThisOrder} hrs for ${quantity}x ${dressType} = ${totalWorkloadHours} hrs total. ` +
    `At ${dailyCapacityHours} hrs/day (${workingDayLabels}), ${workingDaysRequired} working day(s) needed -> ` +
    `Expected Ready: ${formattedDate}.${priorityNote}`;

  return {
    estimatedHours,
    expectedCompletionDate,
    schedulingExplanation,
    schedulingMeta: {
      queuedHoursAhead,
      dailyCapacityHours,
      workingDaysRequired,
      calculatedAt: new Date(),
    },
  };
}

/**
 * Recalculate expected completion dates for all active (pending) orders.
 * Called whenever workload changes (order created/updated/deleted/reassigned or settings changed).
 */
export async function recalculatePendingSchedules() {
  const settings = await ShopSettings.getSettings();
  const activeOrders = await Order.find({
    status: { $nin: ['Ready', 'Collected'] },
    $or: [
      { bookingSource: { $ne: 'Online' } },
      { bookingStatus: 'Accepted' },
    ],
  }).sort({ priority: -1, orderDate: 1, createdAt: 1 });

  const workers = await Worker.find();
  const workerMap = new Map(workers.map((w) => [w._id.toString(), w]));
  const totalShopCapacity =
    workers.filter((w) => w.isAvailable).reduce((s, w) => s + (w.dailyWorkingHours || 8), 0) ||
    settings.dailyWorkingHours ||
    8;

  // Track cumulative hours per worker (and 'unassigned' pool) in queue order
  const workerQueueHours = new Map();
  const workerQueueCounts = new Map();
  const updatedOrders = [];

  for (const order of activeOrders) {
    // Recompute estimatedHours from current ShopSettings durations
    const recalculatedEstimatedHours = getOrderEstimatedHours(order, settings);
    const remainingForOrder = Number(
      (recalculatedEstimatedHours * (STATUS_PROGRESS_FACTOR[order.status] ?? 1)).toFixed(2)
    );

    const workerKey = order.worker ? order.worker.toString() : 'unassigned';
    const worker = order.worker ? workerMap.get(workerKey) : null;

    const dailyCapacityHours = worker
      ? worker.dailyWorkingHours || settings.dailyWorkingHours || 8
      : totalShopCapacity;
    const workingDays =
      worker && worker.workingDays?.length > 0
        ? worker.workingDays
        : settings.workingDays || [1, 2, 3, 4, 5, 6];

    const queuedHoursAhead = Number((workerQueueHours.get(workerKey) || 0).toFixed(2));
    const ordersAheadCount = workerQueueCounts.get(workerKey) || 0;
    const totalHours = Number((queuedHoursAhead + remainingForOrder).toFixed(2));
    const workingDaysRequired = Math.max(1, Math.ceil(totalHours / dailyCapacityHours));
    const expectedCompletionDate = addWorkingDays(new Date(), workingDaysRequired, workingDays);

    const workingDayLabels = workingDays.map((d) => DAY_NAMES[d]).join(', ');
    const formattedDate = expectedCompletionDate.toLocaleDateString('en-IN', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const scopeLabel = worker ? `Worker ${worker.name}` : 'Shop queue';
    const explanation =
      `${scopeLabel}: ${queuedHoursAhead} hrs queued across ${ordersAheadCount} pending order(s) + ` +
      `${remainingForOrder} hrs remaining for ${order.quantity}x ${order.dressType} = ${totalHours} hrs total. ` +
      `At ${dailyCapacityHours} hrs/day (${workingDayLabels}), ${workingDaysRequired} working day(s) needed -> ` +
      `Expected Ready: ${formattedDate}.`;

    order.estimatedHours = recalculatedEstimatedHours;
    if (!order.manualCompletionDate) {
      order.expectedCompletionDate = expectedCompletionDate;
      order.schedulingExplanation = explanation;
    } else {
      const manualDate = new Date(order.expectedCompletionDate).toLocaleDateString('en-IN');
      order.schedulingExplanation = `Admin-confirmed completion date: ${manualDate}. ${explanation}`;
    }
    order.schedulingMeta = {
      queuedHoursAhead,
      dailyCapacityHours,
      workingDaysRequired,
      calculatedAt: new Date(),
    };
    await order.save();

    workerQueueHours.set(workerKey, queuedHoursAhead + remainingForOrder);
    workerQueueCounts.set(workerKey, ordersAheadCount + 1);
    updatedOrders.push(order);
  }

  return updatedOrders;
}
