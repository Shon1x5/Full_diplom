import { Request, Response, NextFunction } from 'express';
export declare class AnalyticsController {
    /**
     * GET /api/analytics/summary
     * Query: ?userId=<n>  (admin только)
     */
    getSummary(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/analytics/timeline
     * Query: ?productId=<n>&days=<30>&userId=<n>
     */
    getTimeline(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/analytics/keywords
     * Query: ?productId=<n>&limit=<20>
     */
    getKeywords(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/analytics/distribution
     * Распределение по маркетплейсам
     */
    getDistribution(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/analytics/product/:productId
     * Полная аналитика продукта
     */
    getProductAnalytics(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const analyticsController: AnalyticsController;
//# sourceMappingURL=analyticsController.d.ts.map