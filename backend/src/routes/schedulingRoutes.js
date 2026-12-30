import express from 'express';
import {
  getSchedulingOverview,
  previewSchedule,
  recalculateAllSchedules,
} from '../controllers/schedulingController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('admin'));

router.post('/preview', previewSchedule);
router.get('/overview', getSchedulingOverview);
router.post('/recalculate', recalculateAllSchedules);

export default router;
