import { SentimentResult } from '../types';
export declare class SentimentService {
    /**
     * Анализ тональности текста
     */
    analyzeText(text: string): Promise<SentimentResult>;
    /**
     * Алиас для parserService
     */
    analyzeReview(text: string): Promise<SentimentResult>;
    /**
     * Batch-анализ
     */
    analyzeBatch(texts: string[]): Promise<SentimentResult[]>;
}
export declare const sentimentService: SentimentService;
//# sourceMappingURL=sentimentService.d.ts.map