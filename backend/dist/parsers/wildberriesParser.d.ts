import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';
export declare class WildberriesParser extends BaseParser {
    constructor();
    /**
     * Извлечение ID продукта из URL
     */
    private extractProductId;
    /**
     * Получение информации о продукте
     */
    getProductInfo(url: string): Promise<ProductInfo>;
    /**
     * Получение общего количества отзывов
     */
    getTotalReviews(url: string): Promise<number>;
    /**
     * Парсинг одной страницы отзывов
     */
    parsePage(url: string, page: number): Promise<ParsedReview[]>;
}
//# sourceMappingURL=wildberriesParser.d.ts.map