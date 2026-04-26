"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SentimentAnalyzer = void 0;
const tokenizer_1 = require("./tokenizer");
const redis_1 = require("../config/redis");
const database_1 = require("../config/database");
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
            if (await this.isNegation(word)) {
                negationMultiplier *= -1;
                negations.push(word);
                continue;
            }
            if (await this.isIntensifier(word)) {
                const intensifierValue = await this.getIntensifierValue(word);
                intensifierMultiplier *= intensifierValue;
                intensifiers.push(word);
                continue;
            }
            const positiveScore = await this.getPositiveScore(word);
            if (positiveScore !== 0) {
                score += positiveScore * intensifierMultiplier * negationMultiplier;
                positiveWords.push(word);
                intensifierMultiplier = 1;
                negationMultiplier = 1;
                continue;
            }
            const negativeScore = await this.getNegativeScore(word);
            if (negativeScore !== 0) {
                score += negativeScore * intensifierMultiplier * negationMultiplier;
                negativeWords.push(word);
                intensifierMultiplier = 1;
                negationMultiplier = 1;
                continue;
            }
            negationMultiplier = 1;
            intensifierMultiplier = 1;
        }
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
            sentiment: label,
            confidence,
            details: { positiveWords, negativeWords, intensifiers, negations }
        };
    }
    // ─── Redis или PostgreSQL ──────────────────────────────────────────────────
    static async lookup(redisKey, dbType, word) {
        if (redis_1.redisAvailable) {
            try {
                const val = await redis_1.redisClient.hGet(redisKey, word);
                return val ?? null;
            }
            catch {
                // Redis упал в процессе — падаем в БД
            }
        }
        // Fallback: PostgreSQL
        try {
            const res = await database_1.pool.query('SELECT weight FROM dictionaries WHERE type = $1 AND word = $2 LIMIT 1', [dbType, word]);
            return res.rows.length > 0 ? String(res.rows[0].weight) : null;
        }
        catch {
            return null;
        }
    }
    static async isNegation(word) {
        const val = await this.lookup(this.NEGATIONS_KEY, 'negation', word);
        return val !== null;
    }
    static async isIntensifier(word) {
        const val = await this.lookup(this.INTENSIFIERS_KEY, 'intensifier', word);
        return val !== null;
    }
    static async getIntensifierValue(word) {
        const val = await this.lookup(this.INTENSIFIERS_KEY, 'intensifier', word);
        return val ? parseFloat(val) : 1;
    }
    static async getPositiveScore(word) {
        const val = await this.lookup(this.POSITIVE_KEY, 'positive', word);
        return val ? parseFloat(val) : 0;
    }
    static async getNegativeScore(word) {
        const val = await this.lookup(this.NEGATIVE_KEY, 'negative', word);
        return val ? parseFloat(val) : 0;
    }
}
exports.SentimentAnalyzer = SentimentAnalyzer;
SentimentAnalyzer.POSITIVE_KEY = 'dict:positive';
SentimentAnalyzer.NEGATIVE_KEY = 'dict:negative';
SentimentAnalyzer.INTENSIFIERS_KEY = 'dict:intensifiers';
SentimentAnalyzer.NEGATIONS_KEY = 'dict:negations';
SentimentAnalyzer.NEUTRAL_THRESHOLD = 0.1;
//# sourceMappingURL=sentimentAnalyzer.js.map