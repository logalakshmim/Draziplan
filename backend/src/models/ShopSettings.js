import mongoose from 'mongoose';

const shopSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    shopName: {
      type: String,
      default: 'DarziPlan Tailoring Studio',
      trim: true,
    },
    shopPhone: {
      type: String,
      default: '+91 98765 43210',
      trim: true,
    },
    shopAddress: {
      type: String,
      default: 'Main Bazaar Road, Chennai, Tamil Nadu',
      trim: true,
    },
    dailyWorkingHours: {
      type: Number,
      default: 8,
      min: 1,
      max: 18,
    },
    // 0 = Sunday, 1 = Monday ... 6 = Saturday
    workingDays: {
      type: [Number],
      default: [1, 2, 3, 4, 5, 6],
    },
    dressDurations: {
      Shirt: { type: Number, default: 2, min: 0.5 },
      Pant: { type: Number, default: 2.5, min: 0.5 },
      Blouse: { type: Number, default: 8, min: 0.5 },
      Kurta: { type: Number, default: 3, min: 0.5 },
      Salwar: { type: Number, default: 4, min: 0.5 },
      Other: { type: Number, default: 3, min: 0.5 },
    },
    defaultPrices: {
      Shirt: { type: Number, default: 500, min: 0 },
      Pant: { type: Number, default: 600, min: 0 },
      Blouse: { type: Number, default: 950, min: 0 },
      Kurta: { type: Number, default: 700, min: 0 },
      Salwar: { type: Number, default: 850, min: 0 },
      Other: { type: Number, default: 500, min: 0 },
    },
  },
  { timestamps: true }
);

/**
 * Helper to always fetch or initialize the singleton ShopSettings document.
 */
shopSettingsSchema.statics.getSettings = async function getSettings() {
  let settings = await this.findOne({ key: 'default' });
  if (!settings) {
    settings = await this.create({ key: 'default' });
  }
  return settings;
};

const ShopSettings = mongoose.model('ShopSettings', shopSettingsSchema);
export default ShopSettings;
