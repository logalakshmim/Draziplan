import mongoose from 'mongoose';

export const DRESS_TYPES = [
  'Shirt',
  'Pant',
  'Blouse',
  'Kurti',
  'Chudithar',
  'Kurta',
  'Salwar',
  'Other',
];

const measurementSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
      index: true,
    },
    dressType: {
      type: String,
      enum: DRESS_TYPES,
      required: [true, 'Dress type is required'],
    },
    label: {
      type: String,
      trim: true,
      default: 'Standard Fit',
    },
    unit: {
      type: String,
      enum: ['inches', 'cm'],
      default: 'inches',
    },
    values: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    takenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const Measurement = mongoose.model('Measurement', measurementSchema);
export default Measurement;
