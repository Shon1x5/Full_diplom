"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sentimentService = exports.SentimentService = void 0;
// backend/src/services/sentimentService.ts
const sentimentAnalyzer_1 = require("../nlp/sentimentAnalyzer");
const logger_1 = require("../utils/logger");
class SentimentService {
    /**
     * Анализ тональности текста
     */
    async analyzeText(text) {
        try {
            const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze(text);
            // SentimentAnalyzer возвращает { score, label, confidence, details }
            // SentimentResult ожидает { score, sentiment, confidence, details }
            return {
                score: result.score,
                sentiment: result.label ?? 'neutral',
                confidence: result.confidence,
                details: result.details
            };
        }
        catch (error) {
            logger_1.logger.error('Sentiment analysis error:', error);
            return { score: 0, sentiment: 'neutral', confidence: 0 };
        }
    }
    /**
     * Алиас для parserService
     */
    async analyzeReview(text) {
        return this.analyzeText(text);
    }
    /**
     * Batch-анализ
     */
    async analyzeBatch(texts) {
        return Promise.all(texts.map(t => this.analyzeText(t)));
    }
}
exports.SentimentService = SentimentService;
exports.sentimentService = new SentimentService();
//# sourceMappingURL=sentimentService.js.map