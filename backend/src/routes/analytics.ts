// src/routes/analytics.ts
import { Router } from 'express';
import { analyticsController } from '../controllers/analyticsController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Все роуты аналитики требуют авторизации
router.use(authMiddleware);

// GET /api/analytics/summary — общая сводка
router.get('/summary', analyticsController.getSummary.bind(analyticsController));

// GET /api/analytics/timeline — временная шкала тональностей
router.get('/timeline', analyticsController.getTimeline.bind(analyticsController));

// GET /api/analytics/keywords — ключевые слова
router.get('/keywords', analyticsController.getKeywords.bind(analyticsController));

// GET /api/analytics/distribution — распределение по маркетплейсам
router.get('/distribution', analyticsController.getDistribution.bind(analyticsController));

// GET /api/analytics/aspects — аспектный анализ тональности
router.get('/aspects', analyticsController.getAspects.bind(analyticsController));

// GET /api/analytics/product/:productId — аналитика конкретного продукта
router.get('/product/:productId', analyticsController.getProductAnalytics.bind(analyticsController));

export default router;
