import { z } from 'zod';
import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const paymentSchema = z.object({
  order: z.string().min(1, 'Order is required'),
  amount: z.coerce.number().min(1, 'Payment amount must be at least 1'),
  paymentType: z.enum(['Advance', 'Installment', 'Final']).optional().default('Installment'),
  paymentMethod: z
    .enum(['Cash', 'UPI', 'Card', 'Bank Transfer'])
    .optional()
    .default('Cash'),
  paymentDate: z.string().optional(),
  referenceNumber: z.string().trim().optional().default(''),
  notes: z.string().trim().optional().default(''),
});

/**
 * Helper to recalculate paidAmount, remainingBalance, and paymentStatus on an Order.
 */
async function syncOrderPaymentTotals(orderId) {
  const order = await Order.findById(orderId);
  if (!order) return null;

  const payments = await Payment.find({ order: order._id });
  const totalPaid = Number(
    payments.reduce((sum, p) => sum + Number(p.amount || 0), 0).toFixed(2)
  );
  const remaining = Math.max(0, Number((order.totalAmount - totalPaid).toFixed(2)));

  order.paidAmount = totalPaid;
  order.remainingBalance = remaining;
  order.paymentStatus =
    remaining === 0 && order.totalAmount > 0
      ? 'Paid'
      : totalPaid > 0
      ? 'Partial'
      : 'Unpaid';

  await order.save();
  return order;
}

/**
 * @desc    List payments (Admin: all; Customer: own payments)
 * @route   GET /api/payments
 * @access  Private (Admin, Customer)
 */
export const getPayments = asyncHandler(async (req, res) => {
  const { orderId, customerId } = req.query;
  const filter = {};

  if (req.user.role === 'customer') {
    const customerProfile = await Customer.findOne({ user: req.user._id });
    if (!customerProfile) {
      return res.status(200).json({
        success: true,
        count: 0,
        payments: [],
        summary: { totalCollected: 0, totalPendingBalance: 0 },
      });
    }
    filter.customer = customerProfile._id;
  } else {
    if (customerId) filter.customer = customerId;
  }

  if (orderId) filter.order = orderId;

  const payments = await Payment.find(filter)
    .populate('customer', 'name phone')
    .populate('order', 'orderNumber dressType totalAmount paidAmount remainingBalance paymentStatus')
    .sort({ paymentDate: -1, createdAt: -1 });

  const totalCollected = Number(
    payments.reduce((sum, p) => sum + Number(p.amount || 0), 0).toFixed(2)
  );

  // Also compute pending balance summary for customer or shop
  const orderFilter = req.user.role === 'customer' ? { customer: filter.customer } : {};
  const orders = await Order.find(orderFilter).select('totalAmount paidAmount remainingBalance');
  const totalPendingBalance = Number(
    orders.reduce((sum, o) => sum + Number(o.remainingBalance || 0), 0).toFixed(2)
  );
  const totalBilled = Number(
    orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0).toFixed(2)
  );

  res.status(200).json({
    success: true,
    count: payments.length,
    payments,
    summary: {
      totalBilled,
      totalCollected,
      totalPendingBalance,
    },
  });
});

/**
 * @desc    Record a new payment (advance, installment, or final)
 * @route   POST /api/payments
 * @access  Admin
 */
export const createPayment = asyncHandler(async (req, res) => {
  const { order: orderId, amount, paymentType, paymentMethod, paymentDate, referenceNumber, notes } =
    req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.remainingBalance <= 0) {
    throw new ApiError(400, 'This order is already fully paid.');
  }

  if (amount > order.remainingBalance) {
    throw new ApiError(
      400,
      `Payment amount (Rs. ${amount}) exceeds remaining balance (Rs. ${order.remainingBalance}).`
    );
  }

  const resolvedType =
    amount === order.remainingBalance ? 'Final' : paymentType || 'Installment';

  const payment = await Payment.create({
    order: order._id,
    customer: order.customer,
    amount,
    paymentType: resolvedType,
    paymentMethod,
    paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
    referenceNumber: referenceNumber || '',
    notes: notes || '',
    recordedBy: req.user._id,
  });

  const updatedOrder = await syncOrderPaymentTotals(order._id);
  const populated = await Payment.findById(payment._id)
    .populate('customer', 'name phone')
    .populate('order', 'orderNumber dressType totalAmount paidAmount remainingBalance paymentStatus');

  res.status(201).json({
    success: true,
    message: 'Payment recorded successfully.',
    payment: populated,
    order: updatedOrder,
  });
});

/**
 * @desc    Delete a payment entry and sync order balance
 * @route   DELETE /api/payments/:id
 * @access  Admin
 */
export const deletePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    throw new ApiError(404, 'Payment record not found.');
  }

  const orderId = payment.order;
  await payment.deleteOne();
  const updatedOrder = await syncOrderPaymentTotals(orderId);

  res.status(200).json({
    success: true,
    message: 'Payment removed and order balance updated.',
    order: updatedOrder,
  });
});
