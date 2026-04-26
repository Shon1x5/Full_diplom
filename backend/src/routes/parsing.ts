// src/routes/parsing.ts
import { Router } from 'express';
import { parsingController } from '../controllers/parsingController';
import { authMiddleware } from '../middleware/auth';
import { validate, validationSchemas } from '../middleware/validator';
import { parsingRateLimit } from '../middleware/rateLimit';

const router = Router();

// Все роуты парсинга требуют авторизации
router.use(authMiddleware);

// POST /api/parsing/start — запустить парсинг
router.post(
  '/start',
  parsingRateLimit,
  validate(validationSchemas.startParsing),
  parsingController.startParsing.bind(parsingController)
);

// GET /api/parsing/products — список продуктов пользователя
router.get(
  '/products',
  parsingController.getProducts.bind(parsingController)
);

// GET /api/parsing/tasks — список задач пользователя
router.get(
  '/tasks',
  parsingController.getUserTasks.bind(parsingController)
);

// GET /api/parsing/status/:taskId — статус конкретной задачи
router.get(
  '/status/:taskId',
  parsingController.getTaskStatus.bind(parsingController)
);

// GET /api/parsing/results/:productId — отзывы продукта
router.get(
  '/results/:productId',
  parsingController.getResults.bind(parsingController)
);

// DELETE /api/parsing/products/:productId — удалить продукт
router.delete(
  '/products/:productId',
  parsingController.deleteProduct.bind(parsingController)
);

// DELETE /api/parsing/tasks/:taskId — отменить задачу
router.delete(
  '/tasks/:taskId',
  parsingController.cancelTask.bind(parsingController)
);

export default router;
