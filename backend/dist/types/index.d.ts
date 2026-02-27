export interface User {
    id: number;
    email: string;
    password?: string;
    role: 'admin' | 'user';
    created_at: Date;
    updated_at?: Date;
}
export interface Product {
    id: number;
    marketplace: 'wildberries' | 'ozon' | 'yandex';
    product_url: string;
    product_name: string | null;
    product_external_id: string | null;
    created_at: Date;
    updated_at?: Date;
}
export interface Review {
    id: number;
    product_id: number;
    author: string | null;
    rating: number;
    text: string;
    review_date: Date | null;
    sentiment: 'positive' | 'negative' | 'neutral' | null;
    sentiment_score: number | null;
    created_at: Date;
}
export interface ParsingTask {
    id: number;
    user_id: number;
    product_id: number;
    status: 'pending' | 'running' | 'completed' | 'failed';
    progress: number;
    total_reviews: number;
    parsed_reviews: number;
    error: string | null;
    created_at: Date;
    completed_at: Date | null;
    updated_at: Date;
}
export interface JwtPayload {
    userId: number;
    email: string;
    role: string;
}
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    timestamp: string;
}
export interface SentimentResult {
    score: number;
    label: 'positive' | 'negative' | 'neutral';
    confidence: number;
    details?: {
        positiveWords: string[];
        negativeWords: string[];
        intensifiers: string[];
        negations: string[];
    };
}
export interface AnalyticsResult {
    productId: number;
    productName: string | null;
    totalReviews: number;
    averageRating: number;
    sentimentDistribution: {
        positive: {
            count: number;
            percentage: number;
        };
        negative: {
            count: number;
            percentage: number;
        };
        neutral: {
            count: number;
            percentage: number;
        };
    };
    ratingDistribution: {
        1: {
            count: number;
            percentage: number;
        };
        2: {
            count: number;
            percentage: number;
        };
        3: {
            count: number;
            percentage: number;
        };
        4: {
            count: number;
            percentage: number;
        };
        5: {
            count: number;
            percentage: number;
        };
    };
    timelineData: Array<{
        month: string;
        positive: number;
        negative: number;
        neutral: number;
        total: number;
    }>;
    topKeywords: {
        positive: Array<{
            word: string;
            count: number;
        }>;
        negative: Array<{
            word: string;
            count: number;
        }>;
    };
}
export interface ParsedReview {
    author: string | null;
    rating: number;
    text: string;
    date: Date | null;
}
export interface ParsingTaskUpdate {
    progress?: number;
    parsed_reviews?: number;
    status?: 'pending' | 'running' | 'completed' | 'failed';
    total_reviews?: number;
    error?: string | null;
}
//# sourceMappingURL=index.d.ts.map