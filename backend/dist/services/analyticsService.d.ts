export interface SentimentDistribution {
    positive: number;
    negative: number;
    neutral: number;
    total: number;
    positivePercent: number;
    negativePercent: number;
    neutralPercent: number;
}
export interface TimelinePoint {
    date: string;
    positive: number;
    negative: number;
    neutral: number;
    total: number;
}
export interface KeywordEntry {
    word: string;
    count: number;
    sentiment: 'positive' | 'negative' | 'neutral';
}
export interface SummaryData {
    totalReviews: number;
    totalProducts: number;
    averageRating: number;
    distribution: SentimentDistribution;
    topProducts: Array<{
        id: number;
        name: string;
        marketplace: string;
        reviewCount: number;
        averageRating: number;
        positivePct: number;
    }>;
}
export declare class AnalyticsService {
    /**
     * Общая сводка: счётчики, распределение, топ продуктов
     */
    getSummary(userId?: number): Promise<SummaryData>;
    /**
     * Временна́я шкала тональностей по дням
     */
    getTimeline(productId?: number, days?: number, userId?: number): Promise<TimelinePoint[]>;
    /**
     * Топ ключевых слов из отзывов
     */
    getKeywords(productId?: number, limit?: number, userId?: number): Promise<{
        positive: KeywordEntry[];
        negative: KeywordEntry[];
    }>;
    /**
     * Распределение тональностей по маркетплейсам
     */
    getDistribution(userId?: number): Promise<Array<{
        marketplace: string;
        positive: number;
        negative: number;
        neutral: number;
        total: number;
    }>>;
    /**
     * Полная аналитика конкретного продукта
     */
    getProductAnalytics(productId: number): Promise<{
        product: any;
        distribution: SentimentDistribution;
        timeline: TimelinePoint[];
        keywords: {
            positive: KeywordEntry[];
            negative: KeywordEntry[];
        };
        averageRating: number;
    }>;
}
export declare const analyticsService: AnalyticsService;
//# sourceMappingURL=analyticsService.d.ts.map