import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';
export declare class YandexParser extends BaseParser {
    constructor();
    /**
     * Извлекает числовой ID товара из URL Яндекс.Маркета.
     *
     * Поддерживаемые форматы:
     *  - /product--name/123456
     *  - /product/123456
     *  - /catalog--cat/id/product--name/123456
     *  - любой URL, где встречается последовательность /product.../ЧИСЛО
     *  - fallback: любой длинный числовой фрагмент пути (≥6 цифр)
     */
    private extractProductId;
    getProductInfo(url: string): Promise<ProductInfo>;
    getTotalReviews(url: string): Promise<number>;
    parsePage(url: string, page: number): Promise<ParsedReview[]>;
    private buildReviewsUrl;
    private extractReviews;
    /** Детерминированное псевдослучайное число на основе строки */
    private seededRandom;
    private getMockReviewCount;
    private generateMockReviews;
}
//# sourceMappingURL=yandexParser.d.ts.map