// src/routes/dictionary.ts
import { Router } from 'express';
import { dictionaryController } from '../controllers/dictionaryController';
import { authMiddleware } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';

const router = Router();

// GET /api/dictionaries — только admin
router.get('/', authMiddleware, adminOnly, dictionaryController.getAll.bind(dictionaryController));
router.get('/stats', authMiddleware, adminOnly, dictionaryController.getStats.bind(dictionaryController));
router.get('/:type', authMiddleware, adminOnly, dictionaryController.getByType.bind(dictionaryController));

// Изменение словарей — только admin
router.post(
  '/',
  authMiddleware,
  adminOnly,
  dictionaryController.addWord.bind(dictionaryController)
);

router.put(
  '/:type/:word',
  authMiddleware,
  adminOnly,
  dictionaryController.updateWord.bind(dictionaryController)
);

router.delete(
  '/:type/:word',
  authMiddleware,
  adminOnly,
  dictionaryController.deleteWord.bind(dictionaryController)
);

export default router;
