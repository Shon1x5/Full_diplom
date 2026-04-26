export interface ExportOptions {
    productId?: number;
    userId?: number;
    marketplace?: string;
    sentiment?: 'positive' | 'negative' | 'neutral';
    startDate?: Date;
    endDate?: Date;
    limit?: number;
}
export declare class ExportService {
    /**
     * Получение данных для экспорта
     */
    private fetchReviews;
    /**
     * Экспорт в JSON
     */
    exportJSON(options: ExportOptions): Promise<string>;
    /**
     * Экспорт в CSV
     */
    exportCSV(options: ExportOptions): Promise<string>;
}
export declare const exportService: ExportService;
//# sourceMappingURL=exportService.d.ts.map