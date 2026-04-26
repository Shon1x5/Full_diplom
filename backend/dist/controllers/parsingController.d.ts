import { Request, Response, NextFunction } from 'express';
export declare class ParsingController {
    /**
     * POST /api/parsing/start
     * Тело: { productUrl, marketplace }
     */
    startParsing(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/parsing/status/:taskId
     */
    getTaskStatus(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/parsing/tasks — список задач текущего пользователя
     */
    getUserTasks(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/parsing/products — продукты текущего пользователя
     */
    getProducts(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/parsing/results/:productId — отзывы продукта
     */
    getResults(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * DELETE /api/parsing/products/:productId — удаление продукта
     */
    deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * DELETE /api/parsing/tasks/:taskId — отмена задачи
     */
    cancelTask(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const parsingController: ParsingController;
//# sourceMappingURL=parsingController.d.ts.map