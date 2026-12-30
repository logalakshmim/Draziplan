import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Customer from '../models/Customer.js';
import Worker from '../models/Worker.js';
import Measurement, { DRESS_TYPES } from '../models/Measurement.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import ShopSettings from '../models/ShopSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  calculateEstimatedHours,
  predictOrderSchedule,
  recalculatePendingSchedules,
} from '../services/schedulingService.js';
import { buildReadyWhatsAppNotification } from '../services/whatsappService.js';

const uploadDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../uploads'
);
const measurementValueSchema = z.union([
  z.number().min(0),
  z.string().trim().min(1).transform((value) =>
    Number.isFinite(Number(value)) ? Number(value) : value
  ),
]);

export const createOrderSchema = z.object({
  customer: z.string().min(1).optional(),
  customerDetails: z
    .object({
      name: z.string().trim().min(2),
      phone: z.string().trim().min(7),
      email: z.string().trim().email().optional().or(z.literal('')),
      address: z.string().trim().optional().default(''),
      password: z.string().min(6).optional().or(z.literal('')),
    })
    .optional(),
  worker: z.string().optional().nullable().or(z.literal('')),
  measurement: z.string().optional().nullable().or(z.literal('')),
  measurementValues: z.record(measurementValueSchema).optional(),
  dressType: z.enum(DRESS_TYPES),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  pricePerItem: z.coerce.number().min(0, 'Price must be 0 or more'),
  totalAmount: z.coerce.number().min(0, 'Total amount cannot be negative').optional(),
  advancePayment: z.coerce.number().min(0).optional().default(0),
  paymentMethod: z
    .enum(['Cash', 'UPI', 'Card', 'Bank Transfer'])
    .optional()
    .default('Cash'),
  priority: z.enum(['Normal', 'Urgent']).optional().default('Normal'),
  orderDate: z.string().optional(),
  expectedCompletionDate: z.string().optional(),
  estimatedHours: z.coerce.number().min(0.5).optional(),
  notes: z.string().trim().optional().default(''),
  specialInstructions: z.string().trim().optional().default(''),
  designDescription: z.string().trim().optional().default(''),
  bookingSource: z.enum(['Online', 'Offline / Walk-in']).optional().default('Offline / Walk-in'),
});

export const getOrderReferenceImage = asyncHandler(async (req, res) => {
  const { filename } = req.params;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    throw new ApiError(400, 'Invalid image filename.');
  }

  const order = await Order.findOne({
    referenceImages: {
      $elemMatch: {
        $or: [
          { url: `/api/orders/uploads/${filename}` },
          { url: `/uploads/${filename}` },
        ],
      },
    },
  })
    .populate('customer', 'user')
    .populate('worker', 'user');

  if (!order) throw new ApiError(404, 'Reference image not found.');
  if (
    req.user.role === 'worker' &&
    order.worker?.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You can only view images for tasks assigned to you.');
  }
  if (
    req.user.role === 'customer' &&
    order.customer?.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You can only view images for your own orders.');
  }

  const imagePath = path.resolve(uploadDirectory, filename);
  if (!imagePath.startsWith(`${uploadDirectory}${path.sep}`) || !fs.existsSync(imagePath)) {
    throw new ApiError(404, 'Reference image not found.');
  }
  res.sendFile(imagePath);
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().optional().default(''),
});

export const createOnlineBookingSchema = z.object({
  dressItems: z
    .array(
      z.object({
        dressType: z.enum(DRESS_TYPES),
        quantity: z.coerce.number().int().min(1).default(1),
        measurements: z.record(z.union([z.string(), z.number()])).optional().default({}),
        measurementId: z.string().optional(),
        designDescription: z.string().trim().optional().default(''),
      })
    )
    .min(1, 'Select at least one dress type'),
  measurements: z.record(z.union([z.string(), z.number()])).optional().default({}),
  designDescription: z.string().trim().optional().default(''),
  specialInstructions: z.string().trim().optional().default(''),
  quantity: z.coerce.number().int().min(1).optional(),
});

export const acceptOnlineBookingSchema = z.object({
  worker: z.string().min(1, 'Worker is required'),
  totalAmount: z.coerce.number().min(0, 'Total amount cannot be negative'),
  advancePayment: z.coerce.number().min(0).optional().default(0),
  paymentMethod: z
    .enum(['Cash', 'UPI', 'Card', 'Bank Transfer'])
    .optional()
    .default('Cash'),
  expectedCompletionDate: z.string().optional().refine(
    (value) => !value || Number.isFinite(new Date(value).getTime()),
    'Expected completion date is invalid'
  ),
  notes: z.string().trim().optional().default(''),
});

async function generateOrderNumber() {
  const year = new Date().getFullYear();
  const count = await Order.countDocuments();
  const seq = String(count + 1).padStart(4, '0');
  const candidate = `DZ-${year}-${seq}`;
  const exists = await Order.findOne({ orderNumber: candidate });
  if (exists) {
    return `DZ-${year}-${Date.now().toString().slice(-5)}`;
  }
  return candidate;
}

export const createOnlineBooking = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ user: req.user._id });
  if (!customer) {
    throw new ApiError(404, 'Customer profile not found.');
  }

  let dressItems = req.body.dressItems;
  if (typeof dressItems === 'string') {
    try {
      dressItems = JSON.parse(dressItems);
    } catch {
      throw new ApiError(400, 'Dress items are invalid.');
    }
  }
  let measurements = req.body.measurements;
  if (typeof measurements === 'string') {
    try {
      measurements = JSON.parse(measurements);
    } catch {
      throw new ApiError(400, 'Measurements are invalid.');
    }
  }

  const parsed = createOnlineBookingSchema.safeParse({
    ...req.body,
    dressItems,
    measurements,
  });
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.errors[0]?.message || 'Invalid booking details.');
  }

  const resolvedDressItems = await Promise.all(parsed.data.dressItems.map(async (item) => {
    let savedMeasurement = null;
    if (item.measurementId) {
      savedMeasurement = await Measurement.findOne({
        _id: item.measurementId,
        customer: customer._id,
      });
      if (!savedMeasurement) {
        throw new ApiError(400, 'A saved measurement does not belong to this customer.');
      }
    }
    return {
      dressType: item.dressType,
      quantity: item.quantity,
      measurements: Object.keys(item.measurements).length
        ? item.measurements
        : savedMeasurement?.values || {},
      measurement: savedMeasurement?._id || null,
      designDescription: item.designDescription,
    };
  }));
  const referenceImages = (req.files || []).map((file) => ({
    url: `/api/orders/uploads/${file.filename}`,
    originalName: file.originalname,
    mimeType: file.mimetype,
  }));
  const {
    measurements: parsedMeasurements,
    designDescription,
    specialInstructions,
  } = parsed.data;
  const quantity = parsed.data.quantity ||
    parsed.data.dressItems.reduce((sum, item) => sum + item.quantity, 0);
  const primaryDress = resolvedDressItems[0];
  const orderNumber = await generateOrderNumber();

  const booking = await Order.create({
    orderNumber,
    customer: customer._id,
    bookingSource: 'Online',
    bookingStatus: 'Pending Admin Approval',
    dressType: primaryDress.dressType,
    dressItems: resolvedDressItems,
    measurement: primaryDress.measurement,
    quantity,
    measurements: parsedMeasurements,
    designDescription,
    specialInstructions,
    referenceImages,
    pricePerItem: 0,
    totalAmount: 0,
    paidAmount: 0,
    remainingBalance: 0,
    paymentStatus: 'Unpaid',
    status: 'Order Received',
    orderDate: new Date(),
    estimatedHours: 0.5,
    expectedCompletionDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    pickupOnly: true,
    notes: specialInstructions,
    statusHistory: [
      {
        status: 'Order Received',
        updatedBy: req.user._id,
        note: 'Online booking submitted and awaiting admin approval.',
      },
    ],
  });

  const populated = await Order.findById(booking._id)
    .populate('customer', 'name phone email address')
    .populate('worker', 'name phone specialty');

  res.status(201).json({
    success: true,
    message: 'Booking submitted successfully.',
    bookingReference: booking.orderNumber,
    order: populated,
  });
});

export const acceptOnlineBooking = asyncHandler(async (req, res) => {
  const booking = await Order.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (booking.bookingSource !== 'Online') {
    throw new ApiError(400, 'Only online bookings can be accepted through this action.');
  }
  if (booking.bookingStatus === 'Rejected') {
    throw new ApiError(400, 'A rejected booking cannot be accepted.');
  }
  if (booking.bookingStatus === 'Accepted' && booking.acceptedOrder) {
    throw new ApiError(409, 'This booking has already been accepted.');
  }

  const worker = await Worker.findById(req.body.worker);
  if (!worker) throw new ApiError(404, 'Selected worker not found.');

  const totalAmount = Number(req.body.totalAmount);
  const initialPaid = Math.max(0, Number(req.body.advancePayment || 0));
  if (initialPaid > totalAmount) {
    throw new ApiError(400, 'Advance payment cannot exceed the total amount.');
  }
  const remainingBalance = Number((totalAmount - initialPaid).toFixed(2));

  booking.bookingStatus = 'Accepted';
  booking.acceptedAt = new Date();
  booking.acceptedOrder = booking._id;
  booking.worker = worker._id;
  booking.totalAmount = totalAmount;
  booking.pricePerItem = booking.quantity > 0 ? totalAmount / booking.quantity : 0;
  booking.paidAmount = initialPaid;
  booking.remainingBalance = remainingBalance;
  booking.paymentStatus =
    remainingBalance === 0 && totalAmount > 0
      ? 'Paid'
      : initialPaid > 0
      ? 'Partial'
      : 'Unpaid';
  const settings = await ShopSettings.getSettings();
  booking.estimatedHours = booking.dressItems?.length
    ? Number(booking.dressItems.reduce(
      (sum, item) => sum + calculateEstimatedHours(item.dressType, item.quantity, settings),
      0
    ).toFixed(2))
    : calculateEstimatedHours(booking.dressType, booking.quantity, settings);
  booking.manualCompletionDate = Boolean(req.body.expectedCompletionDate);
  if (booking.manualCompletionDate) {
    booking.expectedCompletionDate = new Date(req.body.expectedCompletionDate);
  }
  if (req.body.notes) booking.notes = req.body.notes;
  booking.status = 'Order Received';
  booking.statusHistory.push({
    status: 'Order Received',
    updatedBy: req.user._id,
    note: 'Online booking accepted and assigned as an active tailoring order.',
  });
  await booking.save();

  if (initialPaid > 0) {
    await Payment.create({
      order: booking._id,
      customer: booking.customer,
      amount: initialPaid,
      paymentType: initialPaid >= totalAmount ? 'Final' : 'Advance',
      paymentMethod: req.body.paymentMethod || 'Cash',
      notes: `Advance payment recorded for accepted booking ${booking.orderNumber}`,
      recordedBy: req.user._id,
    });
  }

  await recalculatePendingSchedules();
  const populated = await Order.findById(booking._id)
    .populate('customer', 'name phone email address')
    .populate('worker', 'name phone specialty');

  res.status(200).json({
    success: true,
    message: 'Booking accepted and active order assigned.',
    order: populated,
  });
});

export const rejectOnlineBooking = asyncHandler(async (req, res) => {
  const booking = await Order.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  if (booking.bookingSource !== 'Online') {
    throw new ApiError(400, 'Only online bookings can be rejected through this action.');
  }
  if (booking.bookingStatus === 'Accepted') {
    throw new ApiError(409, 'An accepted booking cannot be rejected.');
  }

  booking.bookingStatus = 'Rejected';
  booking.rejectedAt = new Date();
  booking.rejectionReason = (req.body.reason || '').trim();
  await booking.save();

  res.status(200).json({
    success: true,
    message: 'Booking rejected.',
    order: booking,
  });
});

/**
 * @desc    List orders (scoped by role: Admin=all, Worker=assigned, Customer=own)
 * @route   GET /api/orders
 * @access  Private
 */
export const getOrders = asyncHandler(async (req, res) => {
  const { status, customerId, workerId, search = '' } = req.query;
  const filter = {};

  if (req.user.role === 'worker') {
    const workerProfile = await Worker.findOne({ user: req.user._id });
    if (!workerProfile) {
      return res.status(200).json({ success: true, count: 0, orders: [] });
    }
    filter.worker = workerProfile._id;
  } else if (req.user.role === 'customer') {
    const customerProfile = await Customer.findOne({ user: req.user._id });
    if (!customerProfile) {
      return res.status(200).json({ success: true, count: 0, orders: [] });
    }
    filter.customer = customerProfile._id;
  } else {
    if (customerId) filter.customer = customerId;
    if (workerId) filter.worker = workerId;
  }

  if (status) {
    filter.status = status;
  }

  let orders = await Order.find(filter)
    .populate('customer', 'name phone email')
    .populate('worker', 'name phone specialty dailyWorkingHours')
    .populate('measurement', 'dressType label unit values')
    .populate('dressItems.measurement', 'dressType label unit values')
    .sort({ createdAt: -1 });

  if (search) {
    const q = search.toLowerCase();
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.dressType.toLowerCase().includes(q) ||
        o.customer?.name?.toLowerCase().includes(q) ||
        o.customer?.phone?.toLowerCase().includes(q)
    );
  }

  if (req.user.role === 'customer' && orders.length > 0) {
    const payments = await Payment.find({
      order: { $in: orders.map((order) => order._id) },
    }).sort({ paymentDate: -1 }).lean();
    const paymentsByOrder = new Map();
    for (const payment of payments) {
      const key = payment.order.toString();
      const history = paymentsByOrder.get(key) || [];
      history.push(payment);
      paymentsByOrder.set(key, history);
    }
    orders = orders.map((order) => {
      const record = order.toObject();
      const paymentHistory = paymentsByOrder.get(order._id.toString()) || [];
      const advanceAmount = paymentHistory
        .filter((payment) => payment.paymentType === 'Advance')
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      record.paymentHistory = paymentHistory;
      record.advanceAmount = Number(advanceAmount.toFixed(2));
      record.additionalPayments = Number(
        (Number(order.paidAmount || 0) - advanceAmount).toFixed(2)
      );
      return record;
    });
  }

  res.status(200).json({
    success: true,
    count: orders.length,
    orders,
  });
});

/**
 * @desc    Get single order with measurements & payments
 * @route   GET /api/orders/:id
 * @access  Private (Role-scoped)
 */
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customer', 'name phone email address user')
    .populate('worker', 'name phone specialty dailyWorkingHours user')
    .populate('measurement')
    .populate('dressItems.measurement');

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (
    req.user.role === 'worker' &&
    order.worker?.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You can only view tasks assigned to you.');
  }

  if (
    req.user.role === 'customer' &&
    order.customer?.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You can only view your own orders.');
  }

  const [payments, settings] = await Promise.all([
    Payment.find({ order: order._id }).sort({ paymentDate: -1 }),
    ShopSettings.getSettings(),
  ]);

  const whatsappNotification =
    order.status === 'Ready'
      ? buildReadyWhatsAppNotification({ order, customer: order.customer, settings })
      : null;

  res.status(200).json({
    success: true,
    order,
    payments,
    whatsappNotification,
  });
});

/**
 * @desc    Create a new order with Smart Scheduling & optional advance payment
 * @route   POST /api/orders
 * @access  Admin
 */
export const createOrder = asyncHandler(async (req, res) => {
  const {
    customer: customerId,
    customerDetails,
    worker: workerId,
    measurement: measurementId,
    dressType,
    quantity,
    pricePerItem,
    totalAmount: requestedTotalAmount,
    advancePayment,
    paymentMethod,
    priority,
    orderDate,
    expectedCompletionDate: manualExpectedDate,
    estimatedHours: customEstimatedHours,
    notes,
    specialInstructions,
    designDescription,
    measurementValues = {},
  } = req.body;

  let validWorkerId = null;
  if (workerId) {
    const worker = await Worker.findById(workerId);
    if (!worker) throw new ApiError(404, 'Selected worker not found.');
    validWorkerId = worker._id;
  }

  const savedMeasurement = measurementId ? await Measurement.findById(measurementId) : null;
  if (measurementId && !savedMeasurement) {
    throw new ApiError(404, 'Selected measurement not found.');
  }

  let customer = customerId ? await Customer.findById(customerId) : null;
  let customerLogin = null;
  if (!customer && customerDetails) {
    customer = await Customer.findOne({ phone: customerDetails.phone });
    if (customer && !customer.user) {
      if (!customerDetails.password) {
        throw new ApiError(400, 'A temporary password is required to create this customer login.');
      }
      const loginEmail = customerDetails.email || customer.email || `walkin-${randomUUID()}@darziplan.invalid`;
      const user = await User.create({
        name: customerDetails.name,
        email: loginEmail,
        phone: customerDetails.phone,
        password: customerDetails.password,
        role: 'customer',
      });
      try {
        customer.user = user._id;
        customer.email = customerDetails.email || customer.email || '';
        await customer.save();
        customerLogin = {
          loginIdentifier: customerDetails.email || customer.email || customerDetails.phone,
          loginMethod: customerDetails.email || customer.email ? 'email' : 'phone',
        };
      } catch (error) {
        await User.findByIdAndDelete(user._id);
        throw error;
      }
    } else if (!customer) {
      if (!customerDetails.password) {
        throw new ApiError(400, 'A temporary password is required to create this customer login.');
      }
      const loginEmail = customerDetails.email || `walkin-${randomUUID()}@darziplan.invalid`;
      const user = await User.create({
        name: customerDetails.name,
        email: loginEmail,
        phone: customerDetails.phone,
        password: customerDetails.password,
        role: 'customer',
      });
      try {
        customer = await Customer.create({
          user: user._id,
          name: customerDetails.name,
          phone: customerDetails.phone,
          email: customerDetails.email || '',
          address: customerDetails.address || '',
          createdBy: req.user._id,
        });
        customerLogin = {
          loginIdentifier: customerDetails.email || customerDetails.phone,
          loginMethod: customerDetails.email ? 'email' : 'phone',
        };
      } catch (error) {
        await User.findByIdAndDelete(user._id);
        throw error;
      }
    }
  }
  if (!customer) throw new ApiError(404, 'Customer is required.');

  let validMeasurementId = null;
  if (measurementId) {
    if (savedMeasurement.customer.toString() !== customer._id.toString()) {
      throw new ApiError(403, 'The selected measurement belongs to another customer.');
    }
    validMeasurementId = savedMeasurement._id;
  }

  let measurementValuesSnapshot = measurementValues;
  if (validMeasurementId) {
    measurementValuesSnapshot = savedMeasurement.values || {};
  } else if (Object.keys(measurementValues).length > 0) {
    const savedMeasurement = await Measurement.create({
      customer: customer._id,
      dressType,
      label: `${dressType} Fit`,
      values: measurementValues,
      notes: specialInstructions || '',
      takenBy: req.user._id,
    });
    validMeasurementId = savedMeasurement._id;
  }

  const totalAmount = requestedTotalAmount === undefined
    ? Number((quantity * pricePerItem).toFixed(2))
    : Number(Number(requestedTotalAmount).toFixed(2));
  const resolvedPricePerItem = totalAmount / quantity;
  const initialPaid = Math.max(0, Number(advancePayment || 0));
  if (initialPaid > totalAmount) {
    throw new ApiError(400, 'Advance payment cannot exceed the total amount.');
  }
  const remainingBalance = Number((totalAmount - initialPaid).toFixed(2));
  const paymentStatus =
    remainingBalance === 0 && totalAmount > 0
      ? 'Paid'
      : initialPaid > 0
      ? 'Partial'
      : 'Unpaid';

  const parsedOrderDate = orderDate ? new Date(orderDate) : new Date();
  const schedule = await predictOrderSchedule({
    dressType,
    quantity,
    workerId: validWorkerId,
    orderDate: parsedOrderDate,
    priority,
    customEstimatedHours,
  });

  const orderNumber = await generateOrderNumber();
  const referenceImages = (req.files || []).map((file) => ({
    url: `/api/orders/uploads/${file.filename}`,
    originalName: file.originalname,
    mimeType: file.mimetype,
  }));

  const order = await Order.create({
    orderNumber,
    customer: customer._id,
    bookingSource: 'Offline / Walk-in',
    bookingStatus: 'Accepted',
    acceptedAt: new Date(),
    acceptedOrder: null,
    worker: validWorkerId,
    measurement: validMeasurementId,
    dressType,
    dressItems: [
      {
        dressType,
        quantity,
        measurements: measurementValuesSnapshot,
        measurement: validMeasurementId,
        designDescription: designDescription || '',
      },
    ],
    measurements: measurementValuesSnapshot,
    designDescription: designDescription || '',
    specialInstructions: specialInstructions || '',
    quantity,
    pricePerItem: resolvedPricePerItem,
    totalAmount,
    paidAmount: initialPaid,
    remainingBalance,
    paymentStatus,
    status: 'Order Received',
    priority,
    orderDate: parsedOrderDate,
    estimatedHours: schedule.estimatedHours,
    expectedCompletionDate: manualExpectedDate
      ? new Date(manualExpectedDate)
      : schedule.expectedCompletionDate,
    manualCompletionDate: Boolean(manualExpectedDate),
    schedulingExplanation: manualExpectedDate
      ? `Manual completion date set by shop admin. (${schedule.schedulingExplanation})`
      : schedule.schedulingExplanation,
    schedulingMeta: schedule.schedulingMeta,
    pickupOnly: true,
    notes: notes || '',
    statusHistory: [
      {
        status: 'Order Received',
        updatedBy: req.user._id,
        note: 'Order created at shop (Pickup only - no home delivery).',
      },
    ],
  });

  if (initialPaid > 0) {
    await Payment.create({
      order: order._id,
      customer: customer._id,
      amount: initialPaid,
      paymentType: initialPaid >= totalAmount ? 'Final' : 'Advance',
      paymentMethod: paymentMethod || 'Cash',
      notes: `Initial payment for ${order.orderNumber}`,
      recordedBy: req.user._id,
    });
  }

  const populated = await Order.findById(order._id)
    .populate('customer', 'name phone email')
    .populate('worker', 'name phone specialty')
    .populate('measurement');

  res.status(201).json({
    success: true,
    message: 'Order created with smart schedule prediction.',
    order: populated,
    customerLogin,
  });
});

/**
 * @desc    Update order details / reassign worker & recalculate schedules
 * @route   PUT /api/orders/:id
 * @access  Admin
 */
export const updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const {
    worker,
    measurement,
    dressType,
    quantity,
    pricePerItem,
    priority,
    notes,
  } = req.body;

  if (worker !== undefined) {
    if (worker) {
      const workerDoc = await Worker.findById(worker);
      if (!workerDoc) throw new ApiError(404, 'Worker not found.');
      order.worker = workerDoc._id;
    } else {
      order.worker = null;
    }
  }

  if (measurement !== undefined) {
    order.measurement = measurement || null;
  }
  if (dressType) order.dressType = dressType;
  if (quantity !== undefined) order.quantity = Number(quantity);
  if (pricePerItem !== undefined) order.pricePerItem = Number(pricePerItem);
  if (priority) order.priority = priority;
  if (notes !== undefined) order.notes = notes;

  if (quantity !== undefined || pricePerItem !== undefined) {
    order.totalAmount = Number((order.quantity * order.pricePerItem).toFixed(2));
  }
  order.remainingBalance = Math.max(
    0,
    Number((order.totalAmount - order.paidAmount).toFixed(2))
  );
  order.paymentStatus =
    order.remainingBalance === 0 && order.totalAmount > 0
      ? 'Paid'
      : order.paidAmount > 0
      ? 'Partial'
      : 'Unpaid';

  await order.save();
  await recalculatePendingSchedules();

  const updatedOrder = await Order.findById(order._id)
    .populate('customer', 'name phone email')
    .populate('worker', 'name phone specialty')
    .populate('measurement');

  res.status(200).json({
    success: true,
    message: 'Order updated and schedules recalculated.',
    order: updatedOrder,
  });
});

/**
 * @desc    Update order status (Admin: all statuses; Worker: assigned orders only)
 * @route   PATCH /api/orders/:id/status
 * @access  Admin, Worker
 */
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id).populate('customer', 'name phone email');

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (req.user.role === 'worker') {
    const workerProfile = await Worker.findOne({ user: req.user._id });
    if (
      !workerProfile ||
      !order.worker ||
      order.worker.toString() !== workerProfile._id.toString()
    ) {
      throw new ApiError(403, 'You can only update orders assigned to you.');
    }
    const workerStatuses = ['Order Received', 'Cutting', 'Stitching', 'Finishing', 'Ready'];
    const currentIndex = workerStatuses.indexOf(order.status);
    if (currentIndex < 0 || workerStatuses[currentIndex + 1] !== status) {
      throw new ApiError(400, 'Workers can only advance assigned tasks one step through Ready.');
    }
  }

  order.status = status;
  if (status === 'Ready' && !order.readyAt) {
    order.readyAt = new Date();
  }
  if (status === 'Collected' && !order.collectedAt) {
    order.collectedAt = new Date();
  }

  order.statusHistory.push({
    status,
    updatedBy: req.user._id,
    note: note || `Status updated to ${status}`,
    updatedAt: new Date(),
  });

  await order.save();
  await recalculatePendingSchedules();

  let whatsappNotification = null;
  if (status === 'Ready') {
    const settings = await ShopSettings.getSettings();
    whatsappNotification = buildReadyWhatsAppNotification({
      order,
      customer: order.customer,
      settings,
    });
  }

  const updatedOrder = await Order.findById(order._id)
    .populate('customer', 'name phone email')
    .populate('worker', 'name phone specialty')
    .populate('measurement');

  res.status(200).json({
    success: true,
    message: `Order status updated to ${status}.`,
    order: updatedOrder,
    whatsappNotification,
  });
});

/**
 * @desc    Generate WhatsApp Click-to-Chat link for Ready order pickup notification
 * @route   GET /api/orders/:id/whatsapp
 * @access  Admin
 */
export const getOrderWhatsAppNotification = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('customer', 'name phone');
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const settings = await ShopSettings.getSettings();
  const whatsappNotification = buildReadyWhatsAppNotification({
    order,
    customer: order.customer,
    settings,
  });

  res.status(200).json({
    success: true,
    whatsappNotification,
  });
});

/**
 * @desc    Delete an order and recalculate pending schedules
 * @route   DELETE /api/orders/:id
 * @access  Admin
 */
export const deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  await Payment.deleteMany({ order: order._id });
  await order.deleteOne();
  await recalculatePendingSchedules();

  res.status(200).json({
    success: true,
    message: 'Order deleted and active schedules recalculated.',
  });
});
