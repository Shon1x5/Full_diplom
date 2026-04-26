// src/routes/auth.ts
import { Router } from 'express';
import { authController } from '../controllers/authController';
import { authMiddleware } from '../middleware/auth';
import { validate, validationSchemas } from '../middleware/validator';
import { authRateLimit } from '../middleware/rateLimit';

const router = Router();

// POST /api/auth/register
router.post(
  '/register',
  authRateLimit,
  validate(validationSchemas.register),
  authController.register.bind(authController)
);

// POST /api/auth/login
router.post(
  '/login',
  authRateLimit,
  validate(validationSchemas.login),
  authController.login.bind(authController)
);

// GET /api/auth/me  (требует авторизации)
router.get(
  '/me',
  authMiddleware,
  authController.getMe.bind(authController)
);

// PATCH /api/auth/profile  (требует авторизации)
router.patch(
  '/profile',
  authMiddleware,
  authController.updateProfile.bind(authController)
);

export default router;
