"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = exports.AdminController = void 0;
const queries_1 = require("../db/queries");
const errorHandler_1 = require("../middleware/errorHandler");
const httpResponse_1 = require("../utils/httpResponse");
class AdminController {
    /**
     * GET /api/admin/users — список всех пользователей
     */
    async getUsers(req, res, next) {
        try {
            const users = await queries_1.queries.getAllUsers();
            (0, httpResponse_1.sendSuccess)(res, users);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /api/admin/users/:userId — удалить пользователя
     */
    async deleteUser(req, res, next) {
        try {
            const userId = parseInt(req.params.userId, 10);
            if (isNaN(userId))
                throw new errorHandler_1.ApiError(400, 'Некорректный userId');
            if (userId === req.user.id)
                throw new errorHandler_1.ApiError(400, 'Нельзя удалить самого себя');
            const deleted = await queries_1.queries.deleteUser(userId);
            if (!deleted)
                throw new errorHandler_1.ApiError(404, 'Пользователь не найден');
            (0, httpResponse_1.sendSuccess)(res, { userId }, 'Пользователь удалён');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/admin/tasks — все задачи парсинга всех пользователей
     */
    async getAllTasks(req, res, next) {
        try {
            const tasks = await queries_1.queries.getActiveTasks(); // без userId → все
            (0, httpResponse_1.sendSuccess)(res, tasks);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/admin/stats — общая статистика по системе
     */
    async getStats(req, res, next) {
        try {
            const [users, stats] = await Promise.all([
                queries_1.queries.getAllUsers(),
                queries_1.queries.getOverallStats()
            ]);
            (0, httpResponse_1.sendSuccess)(res, {
                totalUsers: users.length,
                totalReviews: stats.totalReviews,
                totalProducts: stats.totalProducts,
                positive: stats.positive,
                negative: stats.negative,
                neutral: stats.neutral
            });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AdminController = AdminController;
exports.adminController = new AdminController();
//# sourceMappingURL=adminController.js.map