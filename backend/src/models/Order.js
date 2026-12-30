import mongoose from 'mongoose';
import { DRESS_TYPES } from './Measurement.js';

export const ORDER_STATUSES = [
  'Order Received',
  'Cutting',
  'Stitching',
  'Finishing',
  'Ready',
  'Collected',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    note: {
      type: String,
      default: '',
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
      index: true,
      alias: 'customerId',
    },
    bookingSource: {
      type: String,
      enum: ['Online', 'Offline / Walk-in'],
      default: 'Offline / Walk-in',
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: ['Pending Admin Approval', 'Accepted', 'Rejected'],
      default: 'Accepted',
      index: true,
    },
    acceptedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: '' },
    acceptedOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    dressItems: {
      type: [
        new mongoose.Schema(
          {
            dressType: { type: String, enum: DRESS_TYPES, required: true },
            quantity: { type: Number, min: 1, default: 1 },
            measurements: { type: mongoose.Schema.Types.Mixed, default: {} },
            measurement: { type: mongoose.Schema.Types.ObjectId, ref: 'Measurement', default: null },
            designDescription: { type: String, trim: true, default: '' },
          },
          { _id: true }
        ),
      ],
      default: [],
    },
    measurements: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    designDescription: { type: String, trim: true, default: '' },
    specialInstructions: { type: String, trim: true, default: '' },
    referenceImages: {
      type: [
        new mongoose.Schema(
          {
            url: { type: String, required: true },
            originalName: { type: String, default: '' },
            mimeType: { type: String, default: '' },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      default: null,
      index: true,
      alias: 'assignedWorker',
    },
    measurement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Measurement',
      default: null,
    },
    dressType: {
      type: String,
      enum: DRESS_TYPES,
      required: [true, 'Dress type is required'],
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
    pricePerItem: {
      type: Number,
      required: true,
      min: [0, 'Price cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
      alias: 'totalPaid',
    },
    remainingBalance: {
      type: Number,
      default: 0,
      min: 0,
      alias: 'balanceAmount',
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Partial', 'Paid'],
      default: 'Unpaid',
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Order Received',
    },
    priority: {
      type: String,
      enum: ['Normal', 'Urgent'],
      default: 'Normal',
    },
    orderDate: {
      type: Date,
      default: Date.now,
    },
    estimatedHours: {
      type: Number,
      required: true,
      min: [0.5, 'Estimated hours must be at least 0.5'],
    },
    expectedCompletionDate: {
      type: Date,
      required: true,
    },
    manualCompletionDate: {
      type: Boolean,
      default: false,
    },
    schedulingExplanation: {
      type: String,
      default: '',
    },
    schedulingMeta: {
      queuedHoursAhead: { type: Number, default: 0 },
      dailyCapacityHours: { type: Number, default: 8 },
      workingDaysRequired: { type: Number, default: 1 },
      calculatedAt: { type: Date, default: Date.now },
    },
    // Strictly shop pickup only - no home delivery in DarziPlan
    pickupOnly: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    readyAt: {
      type: Date,
      default: null,
    },
    collectedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;
