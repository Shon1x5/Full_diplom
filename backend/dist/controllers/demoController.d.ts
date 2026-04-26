import { Request, Response, NextFunction } from 'express';
export declare const demoController: {
    /**
     * POST /api/demo/seed
     * Загружает демо-данные в БД
     */
    seed(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * POST /api/demo/import-csv
     * Импорт отзывов из CSV-текста
     * Body: { productName, marketplace, csvContent }
     */
    importCsv(req: Request, res: Response, next: NextFunction): Promise<void>;
};
//# sourceMappingURL=demoController.d.ts.map