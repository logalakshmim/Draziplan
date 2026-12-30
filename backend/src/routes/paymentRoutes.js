import express from 'express';
import {
  createPayment,
  deletePayment,
  getPayments,
  paymentSchema,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('admin', 'customer'), getPayments);
router.post('/', authorizeRoles('admin'), validateBody(paymentSchema), createPayment);
router.delete('/:id', authorizeRoles('admin'), deletePayment);

export default router;
