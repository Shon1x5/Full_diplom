import { Request, Response, NextFunction } from 'express';
export declare class ExportController {
    /**
     * Разбираем общие query-параметры экспорта
     */
    private parseOptions;
    /**
     * GET /api/export/json
     */
    exportJSON(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/export/csv
     */
    exportCSV(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const exportController: ExportController;
//# sourceMappingURL=exportController.d.ts.map