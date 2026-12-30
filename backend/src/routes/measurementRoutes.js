import express from 'express';
import {
  createMeasurement,
  deleteMeasurement,
  getMeasurementById,
  getMeasurements,
  measurementSchema,
  saveCustomerMeasurement,
  updateMeasurement,
} from '../controllers/measurementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('admin', 'worker', 'customer'), getMeasurements);
router.post('/mine', authorizeRoles('customer'), saveCustomerMeasurement);
router.get('/:id', authorizeRoles('admin', 'worker', 'customer'), getMeasurementById);
router.post('/', authorizeRoles('admin'), validateBody(measurementSchema), createMeasurement);
router.put('/:id', authorizeRoles('admin'), validateBody(measurementSchema), updateMeasurement);
router.delete('/:id', authorizeRoles('admin'), deleteMeasurement);

export default router;
