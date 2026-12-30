import { z } from 'zod';
import Customer from '../models/Customer.js';
import Measurement from '../models/Measurement.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const customerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name must be at least 2 characters'),
  phone: z.string().trim().min(7, 'Valid phone number is required'),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  address: z.string().trim().optional().default(''),
  notes: z.string().trim().optional().default(''),
});

/**
 * @desc    Get all customers with order counts & balances
 * @route   GET /api/customers
 * @access  Admin
 */
export const getCustomers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const query = search
    ? {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ],
      }
    : {};

  const customers = await Customer.find(query).sort({ createdAt: -1 }).lean();

  // Attach summary counts for each customer
  const customerIds = customers.map((c) => c._id);
  const orderStats = await Order.aggregate([
    { $match: { customer: { $in: customerIds } } },
    {
      $group: {
        _id: '$customer',
        orderCount: { $sum: 1 },
        totalBilled: { $sum: '$totalAmount' },
        totalPendingBalance: { $sum: '$remainingBalance' },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [s._id.toString(), s]));
  const enriched = customers.map((customer) => {
    const stat = statsMap.get(customer._id.toString());
    return {
      ...customer,
      orderCount: stat?.orderCount || 0,
      totalBilled: stat?.totalBilled || 0,
      totalPendingBalance: stat?.totalPendingBalance || 0,
    };
  });

  res.status(200).json({
    success: true,
    count: enriched.length,
    customers: enriched,
  });
});

/**
 * @desc    Get single customer details with measurements, orders, and payments
 * @route   GET /api/customers/:id
 * @access  Admin or owning Customer
 */
export const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }

  // Ownership check for customer role
  if (
    req.user.role === 'customer' &&
    customer.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You are not authorized to view this customer profile.');
  }

  const [measurements, orders, payments] = await Promise.all([
    Measurement.find({ customer: customer._id }).sort({ createdAt: -1 }),
    Order.find({ customer: customer._id })
      .populate('worker', 'name phone specialty')
      .sort({ createdAt: -1 }),
    Payment.find({ customer: customer._id })
      .populate('order', 'orderNumber dressType')
      .sort({ paymentDate: -1 }),
  ]);

  res.status(200).json({
    success: true,
    customer,
    measurements,
    orders,
    payments,
  });
});

/**
 * @desc    Create a new customer
 * @route   POST /api/customers
 * @access  Admin
 */
export const createCustomer = asyncHandler(async (req, res) => {
  const { name, phone, email, address, notes } = req.body;

  const existing = await Customer.findOne({ phone });
  if (existing) {
    throw new ApiError(409, 'A customer with this phone number already exists.');
  }

  const customer = await Customer.create({
    name,
    phone,
    email: email || '',
    address: address || '',
    notes: notes || '',
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Customer created successfully.',
    customer,
  });
});

/**
 * @desc    Update customer details
 * @route   PUT /api/customers/:id
 * @access  Admin or owning Customer
 */
export const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }

  if (
    req.user.role === 'customer' &&
    customer.user?.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You are not authorized to update this profile.');
  }

  const { name, phone, email, address, notes } = req.body;
  customer.name = name ?? customer.name;
  customer.phone = phone ?? customer.phone;
  customer.email = email ?? customer.email;
  customer.address = address ?? customer.address;
  if (req.user.role === 'admin' && notes !== undefined) {
    customer.notes = notes;
  }

  await customer.save();

  res.status(200).json({
    success: true,
    message: 'Customer updated successfully.',
    customer,
  });
});

/**
 * @desc    Delete a customer
 * @route   DELETE /api/customers/:id
 * @access  Admin
 */
export const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }

  const activeOrderCount = await Order.countDocuments({
    customer: customer._id,
    status: { $nin: ['Ready', 'Collected'] },
  });

  if (activeOrderCount > 0) {
    throw new ApiError(
      400,
      'Cannot delete customer with active pending orders. Complete or remove orders first.'
    );
  }

  await Measurement.deleteMany({ customer: customer._id });
  await customer.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Customer deleted successfully.',
  });
});
