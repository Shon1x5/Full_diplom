// src/controllers/analyticsController.ts
import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analyticsService';
import { sendSuccess } from '../utils/httpResponse';
import { redisClient } from '../config/redis';
import { logger } from '../utils/logger';
import { pool } from '../config/database';
import { analyzeAspects } from '../nlp/aspectAnalyzer';

const CACHE_TTL = 5 * 60; // 5 минут

/**
 * Удаляет все кэш-ключи аналитики для указанного пользователя.
 * Вызывается после любого изменения данных (демо, CSV, парсинг).
 */
export async function invalidateUserAnalyticsCache(userId: number): Promise<void> {
  const keys = [
    `analytics:summary:${userId}`,
    `analytics:distribution:${userId}`,
    // Временна́я шкала — разные варианты days (7, 14, 30, 90)
    ...[7, 14, 30, 90].map(d => `analytics:timeline:all:${d}:${userId}`),
    // Ключевые слова — разные варианты limit (10, 20, 50)
    ...[10, 20, 50].map(l => `analytics:keywords:all:${l}:${userId}`),
  ];
  try {
    await redisClient.del(keys);
  } catch (e) {
    logger.warn('Redis cache invalidation failed: ' + e);
  }
}

async function getCached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  try {
    const cached = await redisClient.get(key);
    if (cached) return JSON.parse(cached) as T;
  } catch {
    // Redis недоступен — не блокируем работу
  }
  const data = await fn();
  try {
    await redisClient.setEx(key, CACHE_TTL, JSON.stringify(data));
  } catch (e) {
    logger.warn('Redis cache write failed: ' + e);
  }
  return data;
}

export class AnalyticsController {
  /**
   * GET /api/analytics/summary
   * Query: ?userId=<n>  (admin только)
   */
  async getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Обычный пользователь видит только свои данные
      const parsedUserId = parseInt(req.query.userId as string, 10);
      const userId = req.user!.role === 'admin'
        ? (req.query.userId && !isNaN(parsedUserId) ? parsedUserId : undefined)
        : req.user!.id;

      const cacheKey = `analytics:summary:${userId ?? 'all'}`;
      const data = await getCached(cacheKey, () => analyticsService.getSummary(userId));
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/analytics/timeline
   * Query: ?productId=<n>&days=<30>&userId=<n>
   */
  async getTimeline(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = req.query.productId ? parseInt(req.query.productId as string, 10) : undefined;
      const days      = req.query.days ? parseInt(req.query.days as string, 10) : 30;
      const parsedUserIdTl = parseInt(req.query.userId as string, 10);
      const userId    = req.user!.role === 'admin'
        ? (req.query.userId && !isNaN(parsedUserIdTl) ? parsedUserIdTl : undefined)
        : req.user!.id;

      const cacheKey = `analytics:timeline:${productId ?? 'all'}:${days}:${userId ?? 'all'}`;
      const data = await getCached(cacheKey, () => analyticsService.getTimeline(productId, days, userId));
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/analytics/keywords
   * Query: ?productId=<n>&limit=<20>
   */
  async getKeywords(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = req.query.productId ? parseInt(req.query.productId as string, 10) : undefined;
      const limit     = req.query.limit     ? parseInt(req.query.limit     as string, 10) : 20;
      const userId    = req.user!.role === 'admin' ? undefined : req.user!.id;

      const cacheKey = `analytics:keywords:${productId ?? 'all'}:${limit}:${userId ?? 'all'}`;
      const data = await getCached(cacheKey, () => analyticsService.getKeywords(productId, limit, userId));
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/analytics/distribution
   * Распределение по маркетплейсам
   */
  async getDistribution(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.role === 'admin' ? undefined : req.user!.id;
      const cacheKey = `analytics:distribution:${userId ?? 'all'}`;
      const data = await getCached(cacheKey, () => analyticsService.getDistribution(userId));
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/analytics/aspects?productId=<n>
   * Аспектный анализ тональности
   */
  async getAspects(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = req.query.productId ? parseInt(req.query.productId as string, 10) : undefined;
      const userId    = req.user!.role === 'admin' ? undefined : req.user!.id;

      const cacheKey = `analytics:aspects:${productId ?? 'all'}:${userId ?? 'all'}`;
      const data = await getCached(cacheKey, async () => {
        let query = `
          SELECT r.text, r.sentiment_label
          FROM reviews r
          JOIN products p ON r.product_id = p.id
          WHERE r.text IS NOT NULL
        `;
        const params: any[] = [];
        let idx = 1;
        if (productId) { query += ` AND r.product_id = $${idx++}`; params.push(productId); }
        if (userId)    { query += ` AND p.user_id = $${idx++}`;    params.push(userId); }
        query += ' LIMIT 2000';

        const { rows } = await pool.query(query, params);
        return analyzeAspects(rows);
      });
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/analytics/product/:productId
   * Полная аналитика продукта
   */
  async getProductAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = parseInt(req.params.productId, 10);
      const cacheKey = `analytics:product:${productId}`;
      const data = await getCached(cacheKey, () => analyticsService.getProductAnalytics(productId));
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
