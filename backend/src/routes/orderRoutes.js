import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  acceptOnlineBooking,
  acceptOnlineBookingSchema,
  createOnlineBooking,
  createOrder,
  createOrderSchema,
  deleteOrder,
  getOrderById,
  getOrders,
  getOrderReferenceImage,
  getOrderWhatsAppNotification,
  rejectOnlineBooking,
  updateOrder,
  updateOrderStatus,
  updateOrderStatusSchema,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { ApiError } from '../utils/ApiError.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDirectory = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      callback(null, `${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, callback) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      return callback(new ApiError(400, 'Only JPEG, PNG, WebP, and GIF images are allowed.'));
    }
    callback(null, true);
  },
});

function parseMultipartFields(req, _res, next) {
  for (const field of ['customerDetails', 'measurementValues']) {
    if (typeof req.body[field] !== 'string') continue;
    try {
      req.body[field] = JSON.parse(req.body[field]);
    } catch {
      return next(new ApiError(400, `${field} must contain valid JSON.`));
    }
  }
  return next();
}

router.use(protect);

router.get('/', authorizeRoles('admin', 'worker', 'customer'), getOrders);
router.post(
  '/',
  authorizeRoles('admin'),
  upload.array('referenceImages', 5),
  parseMultipartFields,
  validateBody(createOrderSchema),
  createOrder
);
router.post(
  '/online-bookings',
  authorizeRoles('customer'),
  upload.array('referenceImages', 5),
  createOnlineBooking
);
router.patch(
  '/:id/accept',
  authorizeRoles('admin'),
  validateBody(acceptOnlineBookingSchema),
  acceptOnlineBooking
);
router.patch('/:id/reject', authorizeRoles('admin'), rejectOnlineBooking);
router.get('/uploads/:filename', authorizeRoles('admin', 'worker', 'customer'), getOrderReferenceImage);
router.get('/:id', authorizeRoles('admin', 'worker', 'customer'), getOrderById);
router.put('/:id', authorizeRoles('admin'), updateOrder);
router.patch(
  '/:id/status',
  authorizeRoles('admin', 'worker'),
  validateBody(updateOrderStatusSchema),
  updateOrderStatus
);
router.get('/:id/whatsapp', authorizeRoles('admin'), getOrderWhatsAppNotification);
router.delete('/:id', authorizeRoles('admin'), deleteOrder);

export default router;
