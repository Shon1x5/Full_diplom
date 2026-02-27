// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from './errorHandler';
import { verifyToken } from '../config/jwt';
import { logger } from '../utils/logger';

// Расширяем интерфейс Request, чтобы добавить информацию о пользователе
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        email: string;
        role: string;
      };
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Получаем токен из заголовка Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Токен авторизации не предоставлен');
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      throw new ApiError(401, 'Токен авторизации не предоставлен');
    }

    // Верифицируем токен
    const decoded = verifyToken(token);
    
    if (!decoded) {
      throw new ApiError(401, 'Недействительный токен авторизации');
    }

    // Добавляем информацию о пользователе в запрос
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role
    };

    logger.debug(`Пользователь авторизован: ${decoded.email} (${decoded.role})`);
    
    next();
  } catch (error) {
    next(error);
  }
};