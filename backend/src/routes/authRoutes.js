import express from 'express';
import {
  getMe,
  login,
  loginSchema,
  logout,
  register,
  registerSchema,
  updateLanguage,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.patch('/language', protect, updateLanguage);

export default router;
