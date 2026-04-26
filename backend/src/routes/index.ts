// src/routes/index.ts — агрегатор всех маршрутов API
import { Router } from 'express';
import authRoutes       from './auth';
import parsingRoutes    from './parsing';
import analyticsRoutes  from './analytics';
import dictionaryRoutes from './dictionary';
import exportRoutes     from './export';
import adminRoutes      from './admin';
import demoRoutes       from './demo';

const router = Router();

router.use('/auth',         authRoutes);
router.use('/parsing',      parsingRoutes);
router.use('/analytics',    analyticsRoutes);
router.use('/dictionaries', dictionaryRoutes);
router.use('/export',       exportRoutes);
router.use('/admin',        adminRoutes);
router.use('/demo',         demoRoutes);

// Healthcheck для API-роутера
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
