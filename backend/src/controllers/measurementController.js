import { z } from 'zod';
import Customer from '../models/Customer.js';
import Measurement, { DRESS_TYPES } from '../models/Measurement.js';
import Order from '../models/Order.js';
import Worker from '../models/Worker.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const measurementValueSchema = z.union([
  z.number().min(0),
  z.string().trim().min(1).transform((value) =>
    Number.isFinite(Number(value)) ? Number(value) : value
  ),
]);

export const measurementSchema = z.object({
  customer: z.string().min(1, 'Customer is required'),
  dressType: z.enum(DRESS_TYPES),
  label: z.string().trim().optional().default('Standard Fit'),
  unit: z.enum(['inches', 'cm']).optional().default('inches'),
  values: z
    .record(measurementValueSchema)
    .optional()
    .default({}),
  notes: z.string().trim().optional().default(''),
});

export const customerMeasurementSchema = measurementSchema.omit({ customer: true });

/**
 * @desc    List measurements (Admin/Worker see filtered/all; Customer sees own only)
 * @route   GET /api/measurements
 * @access  Private (Admin, Worker, Customer)
 */
export const getMeasurements = asyncHandler(async (req, res) => {
  const { customerId, dressType } = req.query;
  const filter = {};

  if (req.user.role === 'customer') {
    const customerProfile = await Customer.findOne({ user: req.user._id });
    if (!customerProfile) {
      return res.status(200).json({ success: true, count: 0, measurements: [] });
    }
    filter.customer = customerProfile._id;
  } else if (req.user.role === 'worker') {
    const workerProfile = await Worker.findOne({ user: req.user._id });
    const assignedOrders = workerProfile
      ? await Order.find({ worker: workerProfile._id }).select('measurement dressItems.measurement').lean()
      : [];
    const measurementIds = assignedOrders.flatMap((order) => [
      order.measurement,
      ...(order.dressItems || []).map((item) => item.measurement),
    ]).filter(Boolean);
    filter._id = { $in: measurementIds };
  } else if (customerId) {
    filter.customer = customerId;
  }

  if (dressType) {
    filter.dressType = dressType;
  }

  const measurements = await Measurement.find(filter)
    .populate('customer', 'name phone')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: measurements.length,
    measurements,
  });
});

/**
 * @desc    Get single measurement record
 * @route   GET /api/measurements/:id
 * @access  Private (Admin, Worker, or owning Customer)
 */
export const getMeasurementById = asyncHandler(async (req, res) => {
  const measurement = await Measurement.findById(req.params.id).populate('customer', 'name phone user');
  if (!measurement) {
    throw new ApiError(404, 'Measurement not found.');
  }

  if (
    req.user.role === 'customer' &&
    measurement.customer?.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You are not authorized to view this measurement.');
  }
  if (req.user.role === 'worker') {
    const workerProfile = await Worker.findOne({ user: req.user._id });
    const assignedOrder = workerProfile
      ? await Order.exists({
          worker: workerProfile._id,
          $or: [
            { measurement: measurement._id },
            { 'dressItems.measurement': measurement._id },
          ],
        })
      : false;
    if (!assignedOrder) {
      throw new ApiError(403, 'You can only view measurements for tasks assigned to you.');
    }
  }

  res.status(200).json({
    success: true,
    measurement,
  });
});

/**
 * @desc    Create a measurement record for a customer
 * @route   POST /api/measurements
 * @access  Admin
 */
export const createMeasurement = asyncHandler(async (req, res) => {
  const { customer: customerId, dressType, label, unit, values, notes } = req.body;

  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }

  const cleanedValues = {};
  Object.entries(values || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      cleanedValues[k] = typeof v === 'string' && !Number.isNaN(Number(v)) ? Number(v) : v;
    }
  });

  const measurement = await Measurement.create({
    customer: customer._id,
    dressType,
    label: label || `${dressType} Fit`,
    unit: unit || 'inches',
    values: cleanedValues,
    notes: notes || '',
    takenBy: req.user._id,
  });

  const populated = await measurement.populate('customer', 'name phone');

  res.status(201).json({
    success: true,
    message: 'Measurements saved successfully.',
    measurement: populated,
  });
});

export const saveCustomerMeasurement = asyncHandler(async (req, res) => {
  const parsed = customerMeasurementSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.errors[0]?.message || 'Invalid measurement details.');
  }

  const customer = await Customer.findOne({ user: req.user._id });
  if (!customer) throw new ApiError(404, 'Customer profile not found.');

  const measurement = await Measurement.create({
    ...parsed.data,
    customer: customer._id,
    takenBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Measurements saved successfully.',
    measurement,
  });
});

/**
 * @desc    Update a measurement record
 * @route   PUT /api/measurements/:id
 * @access  Admin
 */
export const updateMeasurement = asyncHandler(async (req, res) => {
  const measurement = await Measurement.findById(req.params.id);
  if (!measurement) {
    throw new ApiError(404, 'Measurement not found.');
  }

  const { dressType, label, unit, values, notes } = req.body;
  measurement.dressType = dressType ?? measurement.dressType;
  measurement.label = label ?? measurement.label;
  measurement.unit = unit ?? measurement.unit;
  if (values) {
    const cleanedValues = {};
    Object.entries(values).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        cleanedValues[k] = typeof v === 'string' && !Number.isNaN(Number(v)) ? Number(v) : v;
      }
    });
    measurement.values = cleanedValues;
  }
  measurement.notes = notes ?? measurement.notes;

  await measurement.save();
  const populated = await measurement.populate('customer', 'name phone');

  res.status(200).json({
    success: true,
    message: 'Measurements updated successfully.',
    measurement: populated,
  });
});

/**
 * @desc    Delete a measurement record
 * @route   DELETE /api/measurements/:id
 * @access  Admin
 */
export const deleteMeasurement = asyncHandler(async (req, res) => {
  const measurement = await Measurement.findById(req.params.id);
  if (!measurement) {
    throw new ApiError(404, 'Measurement not found.');
  }

  await measurement.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Measurement deleted successfully.',
  });
});
