export type Marketplace = 'wildberries' | 'ozon' | 'yandex_market';
export interface ParsingResult {
    taskId: string;
    productId: number;
    reviewsCount: number;
    success: boolean;
    errors?: string[];
}
export declare class ParserService {
    /**
     * Запуск парсинга отзывов
     */
    startParsing(userId: number, productUrl: string, marketplace: Marketplace): Promise<{
        taskId: string;
        message: string;
    }>;
    private validateUrl;
    /** Получаем реальный парсер маркетплейса */
    private getMarketplaceParser;
    private runParsing;
    private getOrCreateProduct;
    private processReview;
    private emitProgress;
    private emitComplete;
    private emitError;
    getTaskStatus(taskId: string): Promise<import("../types").ParsingTask>;
    getUserTasks(userId: number): Promise<import("../types").ParsingTask[]>;
    cancelTask(taskId: string, userId: number): Promise<void>;
}
export declare const parserService: ParserService;
//# sourceMappingURL=parserService.d.ts.map