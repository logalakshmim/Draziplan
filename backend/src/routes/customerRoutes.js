import express from 'express';
import {
  createCustomer,
  customerSchema,
  deleteCustomer,
  getCustomerById,
  getCustomers,
  updateCustomer,
} from '../controllers/customerController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('admin'), getCustomers);
router.post('/', authorizeRoles('admin'), validateBody(customerSchema), createCustomer);
router.get('/:id', authorizeRoles('admin', 'customer'), getCustomerById);
router.put('/:id', authorizeRoles('admin', 'customer'), validateBody(customerSchema), updateCustomer);
router.delete('/:id', authorizeRoles('admin'), deleteCustomer);

export default router;
