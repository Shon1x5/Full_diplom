// src/routes/demo.ts
import { Router } from 'express';
import { demoController } from '../controllers/demoController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

// POST /api/demo/seed — загрузить 50 демо-отзывов
router.post('/seed', demoController.seed.bind(demoController));

// POST /api/demo/import-csv — импорт из CSV
router.post('/import-csv', demoController.importCsv.bind(demoController));

export default router;
