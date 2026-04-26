// src/controllers/authController.ts
import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { sendSuccess } from '../utils/httpResponse';

export class AuthController {
  /**
   * POST /api/auth/register
   * Тело: { email, password, name? }
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, name } = req.body;
      const result = await authService.register({ email, password, name });
      sendSuccess(res, result, 'Регистрация прошла успешно', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/login
   * Тело: { email, password }
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.login({ email, password });
      sendSuccess(res, result, 'Вход выполнен успешно');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/auth/me
   * Требует Bearer-токен
   */
  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const user = await authService.getMe(userId);
      sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/auth/profile
   * Тело: { name?, email?, currentPassword?, newPassword? }
   */
  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const { name, email, currentPassword, newPassword } = req.body;
      const result = await authService.updateProfile(userId, { name, email, currentPassword, newPassword });
      sendSuccess(res, result, 'Профиль обновлён');
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
