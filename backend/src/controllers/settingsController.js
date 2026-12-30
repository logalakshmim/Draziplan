import ShopSettings from '../models/ShopSettings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recalculatePendingSchedules } from '../services/schedulingService.js';

/**
 * @desc    Get shop settings (durations, working hours, working days, default prices)
 * @route   GET /api/settings
 * @access  Private
 */
export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await ShopSettings.getSettings();
  res.status(200).json({
    success: true,
    settings,
  });
});

/**
 * @desc    Update shop settings and recalculate all pending order completion dates
 * @route   PUT /api/settings
 * @access  Admin
 */
export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await ShopSettings.getSettings();
  const {
    shopName,
    shopPhone,
    shopAddress,
    dailyWorkingHours,
    workingDays,
    dressDurations,
    defaultPrices,
  } = req.body;

  if (shopName !== undefined) settings.shopName = shopName;
  if (shopPhone !== undefined) settings.shopPhone = shopPhone;
  if (shopAddress !== undefined) settings.shopAddress = shopAddress;
  if (dailyWorkingHours !== undefined) settings.dailyWorkingHours = Number(dailyWorkingHours);
  if (Array.isArray(workingDays) && workingDays.length > 0) {
    settings.workingDays = workingDays.map(Number);
  }
  if (dressDurations) {
    settings.dressDurations = {
      ...settings.dressDurations.toObject?.(),
      ...dressDurations,
    };
  }
  if (defaultPrices) {
    settings.defaultPrices = {
      ...settings.defaultPrices.toObject?.(),
      ...defaultPrices,
    };
  }

  await settings.save();
  const recalculated = await recalculatePendingSchedules();

  res.status(200).json({
    success: true,
    message: `Settings saved and ${recalculated.length} pending order schedule(s) recalculated.`,
    settings,
  });
});
