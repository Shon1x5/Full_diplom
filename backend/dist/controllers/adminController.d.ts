import { Request, Response, NextFunction } from 'express';
export declare class AdminController {
    /**
     * GET /api/admin/users — список всех пользователей
     */
    getUsers(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * DELETE /api/admin/users/:userId — удалить пользователя
     */
    deleteUser(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/admin/tasks — все задачи парсинга всех пользователей
     */
    getAllTasks(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/admin/stats — общая статистика по системе
     */
    getStats(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const adminController: AdminController;
//# sourceMappingURL=adminController.d.ts.map