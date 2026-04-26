// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// Кастомный класс ошибки для API
export class ApiError extends Error {
  statusCode: number;
  
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }
}

// Мидлвар для обработки ошибок
export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Логируем ошибку
  logger.error(`Ошибка: ${err.message}`);
  logger.error(`Stack: ${err.stack}`);

  // Если это наша кастомная ошибка
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(process.env.NODE_ENV !== 'production' && { errors: err.stack })
    });
  }

  // Если ошибка валидации JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Недействительный токен авторизации'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Токен авторизации истек'
    });
  }

  // Ошибка базы данных (дубликат ключа)
  if (err.message.includes('duplicate key')) {
    return res.status(409).json({
      success: false,
      message: 'Запись с таким ключом уже существует'
    });
  }

  // Непредвиденная ошибка
  return res.status(500).json({
    success: false,
    message: 'Внутренняя ошибка сервера'
  });
};