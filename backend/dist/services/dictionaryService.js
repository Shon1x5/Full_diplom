"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DictionaryService = void 0;
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const errorHandler_1 = require("../middleware/errorHandler");
const logger_1 = require("../utils/logger");
// Маппинг типов словаря → ключи Redis (используются SentimentAnalyzer-ом)
const TYPE_TO_REDIS_KEY = {
    positive: 'dict:positive',
    negative: 'dict:negative',
    intensifier: 'dict:intensifiers',
    negation: 'dict:negations'
};
class DictionaryService {
    async getAll(type) {
        const client = await database_1.pool.connect();
        try {
            const result = await client.query('SELECT id, word, type, weight, created_at FROM dictionaries WHERE type = $1 ORDER BY word', [type]);
            return result.rows;
        }
        finally {
            client.release();
        }
    }
    async add(type, word, weight = 1.0) {
        const client = await database_1.pool.connect();
        try {
            const existing = await client.query('SELECT id FROM dictionaries WHERE type = $1 AND word = $2', [type, word.toLowerCase()]);
            if (existing.rows.length > 0) {
                throw new errorHandler_1.ApiError(409, `Слово "${word}" уже существует в словаре`);
            }
            const result = await client.query(`INSERT INTO dictionaries (type, word, weight, created_at)
         VALUES ($1, $2, $3, NOW())
         RETURNING id, word, type, weight, created_at`, [type, word.toLowerCase(), weight]);
            // Перезагружаем словарь в Redis после изменения
            await this.reloadTypeInRedis(type);
            logger_1.logger.info(`Added to dictionary ${type}: ${word}`);
            return result.rows[0];
        }
        catch (error) {
            logger_1.logger.error('Dictionary add error:', error);
            throw error;
        }
        finally {
            client.release();
        }
    }
    async delete(type, word) {
        const { rowCount } = await database_1.pool.query('DELETE FROM dictionaries WHERE type = $1 AND word = $2', [type, word.toLowerCase()]);
        if ((rowCount ?? 0) > 0) {
            await this.reloadTypeInRedis(type);
        }
        return (rowCount ?? 0) > 0;
    }
    async updateWeight(type, word, weight) {
        const { rowCount } = await database_1.pool.query('UPDATE dictionaries SET weight = $3, updated_at = NOW() WHERE type = $1 AND word = $2', [type, word.toLowerCase(), weight]);
        if ((rowCount ?? 0) > 0) {
            await this.reloadTypeInRedis(type);
        }
        return (rowCount ?? 0) > 0;
    }
    /**
     * Загружает все типы словарей из PostgreSQL в Redis.
     * Вызывается при старте сервера.
     */
    async loadToRedis() {
        if (!redis_1.redisAvailable) {
            console.warn('⚠️  Redis unavailable — dictionaries loaded from DB on each request');
            return;
        }
        for (const type of Object.keys(TYPE_TO_REDIS_KEY)) {
            await this.reloadTypeInRedis(type);
        }
        console.log('✅ Dictionaries loaded to Redis');
    }
    /**
     * Перезагружает один тип словаря в Redis.
     */
    async reloadTypeInRedis(type) {
        if (!redis_1.redisAvailable)
            return;
        const key = TYPE_TO_REDIS_KEY[type];
        const words = await this.getAll(type);
        await redis_1.redisClient.del(key);
        if (words.length > 0) {
            const mapping = {};
            for (const w of words) {
                mapping[w.word] = String(w.weight);
            }
            await redis_1.redisClient.hSet(key, mapping);
        }
    }
}
exports.DictionaryService = DictionaryService;
//# sourceMappingURL=dictionaryService.js.map