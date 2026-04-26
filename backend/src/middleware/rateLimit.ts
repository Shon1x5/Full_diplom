// src/middleware/rateLimit.ts
// Простой in-memory rate limiter без внешних зависимостей
import { Request, Response, NextFunction } from 'express';
import { ApiError } from './errorHandler';

interface RateLimitStore {
  count: number;
  resetAt: number;
}

// ip → store
const store = new Map<string, RateLimitStore>();

// Очищаем записи каждые 10 минут, чтобы не накапливались
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of store.entries()) {
    if (val.resetAt < now) store.delete(key);
  }
}, 10 * 60 * 1000);

/**
 * Создаёт middleware с заданным лимитом запросов за окно времени.
 * @param maxRequests  максимальное кол-во запросов
 * @param windowMs     окно в миллисекундах
 */
export const createRateLimit = (maxRequests: number, windowMs: number) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const key = `${ip}:${req.path}`;
    const now = Date.now();

    let entry = store.get(key);

    if (!entry || entry.resetAt < now) {
      entry = { count: 1, resetAt: now + windowMs };
      store.set(key, entry);
      return next();
    }

    entry.count++;

    if (entry.count > maxRequests) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      throw new ApiError(429, `Слишком много запросов. Повторите через ${retryAfterSec} секунд.`);
    }

    next();
  };
};

// Готовые лимиты
/** 10 запросов в 15 минут — для auth */
export const authRateLimit = createRateLimit(10, 15 * 60 * 1000);

/** 20 запросов в 15 минут — для запуска парсинга */
export const parsingRateLimit = createRateLimit(20, 15 * 60 * 1000);
