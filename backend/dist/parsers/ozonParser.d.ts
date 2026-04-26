import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';
export declare class OzonParser extends BaseParser {
    constructor();
    private extractProductId;
    getProductInfo(url: string): Promise<ProductInfo>;
    private extractOzonProductName;
    getTotalReviews(url: string): Promise<number>;
    parsePage(url: string, page: number): Promise<ParsedReview[]>;
}
//# sourceMappingURL=ozonParser.d.ts.map