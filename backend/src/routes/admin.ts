// src/routes/admin.ts
import { Router } from 'express';
import { adminController } from '../controllers/adminController';
import { authMiddleware } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';

const router = Router();

// Все роуты требуют авторизации + роль admin
router.use(authMiddleware, adminOnly);

router.get('/stats',                          adminController.getStats.bind(adminController));
router.get('/users',                          adminController.getUsers.bind(adminController));
router.delete('/users/:userId',               adminController.deleteUser.bind(adminController));
router.patch('/users/:userId/role',           adminController.changeUserRole.bind(adminController));
router.get('/tasks',                          adminController.getAllTasks.bind(adminController));
router.delete('/tasks/:taskId',               adminController.cancelTask.bind(adminController));
router.get('/products',                       adminController.getAllProducts.bind(adminController));

export default router;
