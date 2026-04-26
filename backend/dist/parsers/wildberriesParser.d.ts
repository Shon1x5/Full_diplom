import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';
export declare class WildberriesParser extends BaseParser {
    constructor();
    private extractNmId;
    /**
     * Получаем imtId (root) по nmId через card API
     */
    private getImtId;
    getProductInfo(url: string): Promise<ProductInfo>;
    getTotalReviews(url: string): Promise<number>;
    parsePage(url: string, page: number): Promise<ParsedReview[]>;
}
//# sourceMappingURL=wildberriesParser.d.ts.map