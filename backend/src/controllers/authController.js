import { z } from 'zod';
import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Worker from '../models/Worker.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearTokenCookie, generateToken, setTokenCookie } from '../utils/jwt.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  phone: z.string().trim().min(7, 'Please enter a valid phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  address: z.string().trim().optional().default(''),
  languagePreference: z.enum(['en', 'ta']).optional().default('en'),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address or customer phone number')
    .transform((value) => value.includes('@') ? value.toLowerCase() : value),
  password: z.string().min(1, 'Password is required'),
  portalRole: z.enum(['admin', 'worker', 'customer']).optional(),
});

function getDisplayEmail(user) {
  return user.email.endsWith('@darziplan.invalid') ? '' : user.email;
}

/**
 * Helper to resolve linked Customer or Worker profile for a user.
 */
async function getLinkedProfiles(user) {
  let customerProfile = null;
  let workerProfile = null;

  if (user.role === 'customer') {
    customerProfile = await Customer.findOne({ user: user._id });
  } else if (user.role === 'worker') {
    workerProfile = await Worker.findOne({ user: user._id });
  }

  return { customerProfile, workerProfile };
}

/**
 * @desc    Register a customer account
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, languagePreference, address } = req.body;
  const role = 'customer';

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role,
    languagePreference,
  });

  // Automatically link or create role-specific profile
  if (role === 'customer') {
    const existingCustomer = await Customer.findOne({
      $or: [{ phone }, { email }],
      user: null,
    });
    if (existingCustomer) {
      existingCustomer.user = user._id;
      existingCustomer.name = existingCustomer.name || name;
      existingCustomer.email = existingCustomer.email || email;
      existingCustomer.address = existingCustomer.address || address;
      await existingCustomer.save();
    } else {
      await Customer.create({
        user: user._id,
        name,
        phone,
        email,
        address: address || '',
      });
    }
  }

  const token = generateToken(user);
  setTokenCookie(res, token);

  const { customerProfile, workerProfile } = await getLinkedProfiles(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: getDisplayEmail(user),
      phone: user.phone,
      role: user.role,
      languagePreference: user.languagePreference,
      customerProfile,
      workerProfile,
    },
  });
});

/**
 * @desc    Authenticate user and set HTTP-only JWT cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password, portalRole } = req.body;

  const userQuery = email.includes('@')
    ? User.findOne({ email })
    : portalRole === 'customer'
    ? User.findOne({ phone: email, role: 'customer' })
    : null;
  const user = userQuery ? await userQuery.select('+password') : null;
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact the shop owner.');
  }

  if (user.role !== portalRole) {
    throw new ApiError(403, `This account cannot sign in to the ${portalRole} portal.`);
  }

  const token = generateToken(user);
  setTokenCookie(res, token);

  const { customerProfile, workerProfile } = await getLinkedProfiles(user);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: getDisplayEmail(user),
      phone: user.phone,
      role: user.role,
      languagePreference: user.languagePreference,
      customerProfile,
      workerProfile,
    },
  });
});

/**
 * @desc    Logout user by clearing HTTP-only cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
export const logout = asyncHandler(async (_req, res) => {
  clearTokenCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

/**
 * @desc    Get currently authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res) => {
  const { customerProfile, workerProfile } = await getLinkedProfiles(req.user);

  res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: getDisplayEmail(req.user),
      phone: req.user.phone,
      role: req.user.role,
      languagePreference: req.user.languagePreference,
      customerProfile,
      workerProfile,
    },
  });
});

/**
 * @desc    Update user's language preference ('en' or 'ta')
 * @route   PATCH /api/auth/language
 * @access  Private
 */
export const updateLanguage = asyncHandler(async (req, res) => {
  const { language } = req.body;
  if (!['en', 'ta'].includes(language)) {
    throw new ApiError(400, "Language must be 'en' or 'ta'.");
  }

  req.user.languagePreference = language;
  await req.user.save();

  res.status(200).json({
    success: true,
    languagePreference: req.user.languagePreference,
  });
});
