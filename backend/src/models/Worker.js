import mongoose from 'mongoose';

const workerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Worker name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Worker phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    specialty: {
      type: String,
      enum: ['All', 'Shirt', 'Pant', 'Blouse', 'Kurta', 'Salwar', 'Other'],
      default: 'All',
    },
    dailyWorkingHours: {
      type: Number,
      default: 8,
      min: [1, 'Daily working hours must be at least 1'],
      max: [16, 'Daily working hours cannot exceed 16'],
    },
    // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    workingDays: {
      type: [Number],
      default: [1, 2, 3, 4, 5, 6],
    },
    experienceYears: {
      type: Number,
      default: 1,
      min: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Worker = mongoose.model('Worker', workerSchema);
export default Worker;
