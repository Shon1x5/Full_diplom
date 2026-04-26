// src/controllers/adminController.ts
import { Request, Response, NextFunction } from 'express';
import { queries } from '../db/queries';
import { ApiError } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/httpResponse';
import { pool } from '../config/database';

export class AdminController {
  /**
   * GET /api/admin/users — список всех пользователей
   */
  async getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await queries.getAllUsers();
      sendSuccess(res, users);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/admin/users/:userId — удалить пользователя
   */
  async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) throw new ApiError(400, 'Некорректный userId');
      if (userId === req.user!.id) throw new ApiError(400, 'Нельзя удалить самого себя');

      const deleted = await queries.deleteUser(userId);
      if (!deleted) throw new ApiError(404, 'Пользователь не найден');

      sendSuccess(res, { userId }, 'Пользователь удалён');
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/admin/users/:userId/role — изменить роль пользователя
   */
  async changeUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) throw new ApiError(400, 'Некорректный userId');
      if (userId === req.user!.id) throw new ApiError(400, 'Нельзя изменить собственную роль');

      const { role } = req.body;
      if (!role || !['user', 'admin'].includes(role)) {
        throw new ApiError(400, 'Роль должна быть "user" или "admin"');
      }

      const updated = await queries.updateUser(userId, { role });
      if (!updated) throw new ApiError(404, 'Пользователь не найден');

      sendSuccess(res, updated, `Роль пользователя изменена на "${role}"`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/admin/tasks — все задачи парсинга всех пользователей
   */
  async getAllTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { rows } = await pool.query(
        `SELECT pt.*, u.email as user_email
         FROM parsing_tasks pt
         LEFT JOIN users u ON pt.user_id = u.id
         ORDER BY pt.created_at DESC
         LIMIT 100`
      );
      sendSuccess(res, rows);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/admin/tasks/:taskId — отменить/удалить задачу
   */
  async cancelTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { taskId } = req.params;
      if (!taskId) throw new ApiError(400, 'Некорректный taskId');

      // Сначала пробуем отменить (если pending/running), иначе удаляем
      const task = await queries.getParsingTaskById(taskId);
      if (!task) throw new ApiError(404, 'Задача не найдена');

      if (task.status === 'pending' || task.status === 'running') {
        await queries.updateParsingTask(taskId, {
          status: 'cancelled',
          completed_at: new Date()
        });
        sendSuccess(res, { taskId }, 'Задача отменена');
      } else {
        await queries.deleteParsingTask(taskId);
        sendSuccess(res, { taskId }, 'Задача удалена');
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/admin/products — все продукты всех пользователей
   */
  async getAllProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { rows } = await pool.query(
        `SELECT p.*, u.email as user_email,
                COUNT(r.id)::int as reviews_count
         FROM products p
         LEFT JOIN users u ON p.user_id = u.id
         LEFT JOIN reviews r ON p.id = r.product_id
         GROUP BY p.id, u.email
         ORDER BY p.created_at DESC`
      );
      sendSuccess(res, rows);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/admin/stats — общая статистика по системе
   */
  async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [users, stats] = await Promise.all([
        queries.getAllUsers(),
        queries.getOverallStats()
      ]);
      sendSuccess(res, {
        totalUsers:   users.length,
        totalReviews: stats.totalReviews,
        totalProducts:stats.totalProducts,
        positive:     stats.positive,
        negative:     stats.negative,
        neutral:      stats.neutral
      });
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
