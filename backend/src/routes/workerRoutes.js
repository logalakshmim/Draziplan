import express from 'express';
import {
  createWorker,
  deleteWorker,
  getWorkers,
  getWorkerRecords,
  updateWorker,
  workerSchema,
} from '../controllers/workerController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('admin'));

router.get('/', getWorkers);
router.get('/records', getWorkerRecords);
router.post('/', validateBody(workerSchema), createWorker);
router.put('/:id', validateBody(workerSchema.partial()), updateWorker);
router.delete('/:id', deleteWorker);

export default router;
