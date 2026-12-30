import express from 'express';
import {
  getAdminDashboard,
  getCustomerDashboard,
  getWorkerDashboard,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/admin', authorizeRoles('admin'), getAdminDashboard);
router.get('/worker', authorizeRoles('worker'), getWorkerDashboard);
router.get('/customer', authorizeRoles('customer'), getCustomerDashboard);

export default router;
