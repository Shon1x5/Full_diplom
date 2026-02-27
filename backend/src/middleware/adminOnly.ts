// src/middleware/adminOnly.ts
import { Request, Response, NextFunction } from 'express';
import { ApiError } from './errorHandler';

export const adminOnly = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Проверяем, что пользователь авторизован (мидлвар auth должен быть вызван до этого)
    if (!req.user) {
      throw new ApiError(401, 'Не авторизован');
    }

    // Проверяем роль
    if (req.user.role !== 'admin') {
      throw new ApiError(403, 'Доступ запрещен. Требуются права администратора');
    }

    next();
  } catch (error) {
    next(error);
  }
};