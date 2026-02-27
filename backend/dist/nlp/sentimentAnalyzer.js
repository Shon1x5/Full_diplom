"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SentimentAnalyzer = void 0;
const tokenizer_1 = require("./tokenizer");
const redis_1 = require("../config/redis");
class SentimentAnalyzer {
    static async analyze(text) {
        const words = tokenizer_1.Tokenizer.extractWords(text);
        let score = 0;
        let negationMultiplier = 1;
        let intensifierMultiplier = 1;
        const positiveWords = [];
        const negativeWords = [];
        const intensifiers = [];
        const negations = [];
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            // Проверяем отрицания
            if (await this.isNegation(word)) {
                negationMultiplier *= -1;
                negations.push(word);
                continue;
            }
            // Проверяем усилители
            if (await this.isIntensifier(word)) {
                const intensifierValue = await this.getIntensifierValue(word);
                intensifierMultiplier *= intensifierValue;
                intensifiers.push(word);
                continue;
            }
            // Проверяем позитивные слова
            const positiveScore = await this.getPositiveScore(word);
            if (positiveScore !== 0) {
                const wordScore = positiveScore * intensifierMultiplier * negationMultiplier;
                score += wordScore;
                positiveWords.push(word);
                intensifierMultiplier = 1;
                continue;
            }
            // Проверяем негативные слова
            const negativeScore = await this.getNegativeScore(word);
            if (negativeScore !== 0) {
                const wordScore = negativeScore * intensifierMultiplier * negationMultiplier;
                score += wordScore;
                negativeWords.push(word);
                intensifierMultiplier = 1;
                continue;
            }
            // Сбрасываем множители
            if (!await this.isIntensifier(word) && !await this.isNegation(word)) {
                negationMultiplier = 1;
                intensifierMultiplier = 1;
            }
        }
        // Нормализуем score от -1 до 1
        score = Math.max(-1, Math.min(1, score / 5));
        let label;
        let confidence;
        if (Math.abs(score) < SentimentAnalyzer.NEUTRAL_THRESHOLD) {
            label = 'neutral';
            confidence = 1 - Math.abs(score);
        }
        else {
            label = score > 0 ? 'positive' : 'negative';
            confidence = Math.abs(score);
        }
        return {
            score,
            label,
            confidence,
            details: {
                positiveWords,
                negativeWords,
                intensifiers,
                negations
            }
        };
    }
    static async isNegation(word) {
        const exists = await redis_1.redisClient.hGet(this.NEGATIONS_KEY, word);
        return exists !== null;
    }
    static async isIntensifier(word) {
        const value = await redis_1.redisClient.hGet(this.INTENSIFIERS_KEY, word);
        return value !== null;
    }
    static async getIntensifierValue(word) {
        const value = await redis_1.redisClient.hGet(this.INTENSIFIERS_KEY, word);
        return value ? parseFloat(value) : 1;
    }
    static async getPositiveScore(word) {
        const value = await redis_1.redisClient.hGet(this.POSITIVE_KEY, word);
        return value ? parseFloat(value) : 0;
    }
    static async getNegativeScore(word) {
        const value = await redis_1.redisClient.hGet(this.NEGATIVE_KEY, word);
        return value ? parseFloat(value) : 0;
    }
}
exports.SentimentAnalyzer = SentimentAnalyzer;
SentimentAnalyzer.POSITIVE_KEY = 'dict:positive';
SentimentAnalyzer.NEGATIVE_KEY = 'dict:negative';
SentimentAnalyzer.INTENSIFIERS_KEY = 'dict:intensifiers';
SentimentAnalyzer.NEGATIONS_KEY = 'dict:negations';
SentimentAnalyzer.NEUTRAL_THRESHOLD = 0.1;
//# sourceMappingURL=sentimentAnalyzer.js.map