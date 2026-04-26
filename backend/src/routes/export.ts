// src/routes/export.ts
import { Router } from 'express';
import { exportController } from '../controllers/exportController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Все роуты экспорта требуют авторизации
router.use(authMiddleware);

// GET /api/export/json  — скачать отзывы как JSON
router.get('/json', exportController.exportJSON.bind(exportController));

// GET /api/export/csv   — скачать отзывы как CSV
router.get('/csv', exportController.exportCSV.bind(exportController));

export default router;
