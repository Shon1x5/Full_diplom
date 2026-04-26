import { SentimentResult } from '../types';
export declare class SentimentAnalyzer {
    private static readonly POSITIVE_KEY;
    private static readonly NEGATIVE_KEY;
    private static readonly INTENSIFIERS_KEY;
    private static readonly NEGATIONS_KEY;
    private static readonly NEUTRAL_THRESHOLD;
    static analyze(text: string): Promise<SentimentResult>;
    private static lookup;
    private static isNegation;
    private static isIntensifier;
    private static getIntensifierValue;
    private static getPositiveScore;
    private static getNegativeScore;
}
//# sourceMappingURL=sentimentAnalyzer.d.ts.map