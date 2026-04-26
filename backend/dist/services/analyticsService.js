"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsService = exports.AnalyticsService = void 0;
// src/services/analyticsService.ts
const database_1 = require("../config/database");
const queries_1 = require("../db/queries");
const errorHandler_1 = require("../middleware/errorHandler");
const logger_1 = require("../utils/logger");
class AnalyticsService {
    /**
     * Общая сводка: счётчики, распределение, топ продуктов
     */
    async getSummary(userId) {
        try {
            const stats = await queries_1.queries.getOverallStats(userId);
            // Средний рейтинг
            let ratingQuery = `SELECT COALESCE(AVG(r.rating), 0) AS avg_rating
                         FROM reviews r
                         JOIN products p ON r.product_id = p.id`;
            const ratingParams = [];
            if (userId) {
                ratingQuery += ' WHERE p.user_id = $1';
                ratingParams.push(userId);
            }
            const { rows: ratingRows } = await database_1.pool.query(ratingQuery, ratingParams);
            const averageRating = parseFloat(ratingRows[0].avg_rating) || 0;
            // Топ-5 продуктов по количеству отзывов
            let topQuery = `
        SELECT
          p.id,
          p.name,
          p.marketplace,
          COUNT(r.id)::int                                               AS review_count,
          COALESCE(AVG(r.rating), 0)                                    AS average_rating,
          ROUND(
            100.0 * COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END)
            / NULLIF(COUNT(r.id), 0), 1
          )                                                              AS positive_pct
        FROM products p
        LEFT JOIN reviews r ON p.id = r.product_id
      `;
            const topParams = [];
            if (userId) {
                topQuery += ' WHERE p.user_id = $1';
                topParams.push(userId);
            }
            topQuery += ' GROUP BY p.id, p.name, p.marketplace ORDER BY review_count DESC LIMIT 5';
            const { rows: topRows } = await database_1.pool.query(topQuery, topParams);
            const total = stats.totalReviews;
            const distribution = {
                positive: stats.positive,
                negative: stats.negative,
                neutral: stats.neutral,
                total,
                positivePercent: total > 0 ? Math.round((stats.positive / total) * 100) : 0,
                negativePercent: total > 0 ? Math.round((stats.negative / total) * 100) : 0,
                neutralPercent: total > 0 ? Math.round((stats.neutral / total) * 100) : 0
            };
            return {
                totalReviews: stats.totalReviews,
                totalProducts: stats.totalProducts,
                averageRating: Math.round(averageRating * 10) / 10,
                distribution,
                topProducts: topRows.map(r => ({
                    id: r.id,
                    name: r.name,
                    marketplace: r.marketplace,
                    reviewCount: r.review_count,
                    averageRating: Math.round(parseFloat(r.average_rating) * 10) / 10,
                    positivePct: parseFloat(r.positive_pct) || 0
                }))
            };
        }
        catch (error) {
            logger_1.logger.error('AnalyticsService.getSummary error:', error);
            throw error;
        }
    }
    /**
     * Временна́я шкала тональностей по дням
     */
    async getTimeline(productId, days = 30, userId) {
        try {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - days);
            let query = `
        SELECT
          DATE(r.date)                                                    AS day,
          COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END)::int AS positive,
          COUNT(CASE WHEN r.sentiment_label = 'negative' THEN 1 END)::int AS negative,
          COUNT(CASE WHEN r.sentiment_label = 'neutral'  THEN 1 END)::int AS neutral,
          COUNT(r.id)::int                                                AS total
        FROM reviews r
        JOIN products p ON r.product_id = p.id
        WHERE r.date >= $1
      `;
            const params = [startDate];
            let idx = 2;
            if (productId) {
                query += ` AND r.product_id = $${idx++}`;
                params.push(productId);
            }
            if (userId) {
                query += ` AND p.user_id = $${idx++}`;
                params.push(userId);
            }
            query += ' GROUP BY DATE(r.date) ORDER BY day ASC';
            const { rows } = await database_1.pool.query(query, params);
            return rows.map(row => ({
                date: row.day instanceof Date
                    ? row.day.toISOString().split('T')[0]
                    : String(row.day),
                positive: row.positive,
                negative: row.negative,
                neutral: row.neutral,
                total: row.total
            }));
        }
        catch (error) {
            logger_1.logger.error('AnalyticsService.getTimeline error:', error);
            throw error;
        }
    }
    /**
     * Топ ключевых слов из отзывов
     */
    async getKeywords(productId, limit = 20, userId) {
        try {
            let query = `
        SELECT r.text, r.sentiment_label
        FROM reviews r
        JOIN products p ON r.product_id = p.id
        WHERE r.text IS NOT NULL
      `;
            const params = [];
            let idx = 1;
            if (productId) {
                query += ` AND r.product_id = $${idx++}`;
                params.push(productId);
            }
            if (userId) {
                query += ` AND p.user_id = $${idx++}`;
                params.push(userId);
            }
            query += ' LIMIT 1000';
            const { rows } = await database_1.pool.query(query, params);
            // Частотный анализ (стоп-слова)
            const stopWords = new Set([
                'и', 'в', 'на', 'с', 'по', 'к', 'за', 'из', 'от', 'до',
                'для', 'что', 'как', 'это', 'но', 'а', 'не', 'же', 'бы',
                'при', 'он', 'она', 'они', 'мы', 'вы', 'я', 'их', 'его',
                'все', 'так', 'уже', 'был', 'или', 'да', 'нет', 'очень',
                'есть', 'то', 'ещё', 'ее', 'мне', 'тоже', 'если', 'тут'
            ]);
            const freq = { positive: {}, negative: {} };
            for (const row of rows) {
                const label = row.sentiment_label;
                if (label !== 'positive' && label !== 'negative')
                    continue;
                const words = row.text
                    .toLowerCase()
                    .replace(/[^а-яёa-z\s]/gi, ' ')
                    .split(/\s+/)
                    .filter(w => w.length > 3 && !stopWords.has(w));
                for (const word of words) {
                    freq[label][word] = (freq[label][word] || 0) + 1;
                }
            }
            const toSorted = (map, sentiment) => Object.entries(map)
                .sort((a, b) => b[1] - a[1])
                .slice(0, limit)
                .map(([word, count]) => ({ word, count, sentiment }));
            return {
                positive: toSorted(freq.positive, 'positive'),
                negative: toSorted(freq.negative, 'negative')
            };
        }
        catch (error) {
            logger_1.logger.error('AnalyticsService.getKeywords error:', error);
            throw error;
        }
    }
    /**
     * Распределение тональностей по маркетплейсам
     */
    async getDistribution(userId) {
        try {
            let query = `
        SELECT
          r.marketplace,
          COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END)::int AS positive,
          COUNT(CASE WHEN r.sentiment_label = 'negative' THEN 1 END)::int AS negative,
          COUNT(CASE WHEN r.sentiment_label = 'neutral'  THEN 1 END)::int AS neutral,
          COUNT(r.id)::int                                                 AS total
        FROM reviews r
        JOIN products p ON r.product_id = p.id
      `;
            const params = [];
            if (userId) {
                query += ' WHERE p.user_id = $1';
                params.push(userId);
            }
            query += ' GROUP BY r.marketplace ORDER BY total DESC';
            const { rows } = await database_1.pool.query(query, params);
            return rows;
        }
        catch (error) {
            logger_1.logger.error('AnalyticsService.getDistribution error:', error);
            throw error;
        }
    }
    /**
     * Полная аналитика конкретного продукта
     */
    async getProductAnalytics(productId) {
        try {
            const { rows: productRows } = await database_1.pool.query('SELECT * FROM products WHERE id = $1', [productId]);
            if (!productRows[0]) {
                throw new errorHandler_1.ApiError(404, 'Продукт не найден');
            }
            const [timeline, keywords, statsRes] = await Promise.all([
                this.getTimeline(productId, 30),
                this.getKeywords(productId),
                database_1.pool.query(`SELECT
             COALESCE(AVG(rating), 0)                                    AS avg_rating,
             COUNT(*)::int                                               AS total,
             COUNT(CASE WHEN sentiment_label = 'positive' THEN 1 END)::int AS positive,
             COUNT(CASE WHEN sentiment_label = 'negative' THEN 1 END)::int AS negative,
             COUNT(CASE WHEN sentiment_label = 'neutral'  THEN 1 END)::int AS neutral
           FROM reviews WHERE product_id = $1`, [productId])
            ]);
            const s = statsRes.rows[0];
            const total = s.total;
            const distribution = {
                positive: s.positive,
                negative: s.negative,
                neutral: s.neutral,
                total,
                positivePercent: total > 0 ? Math.round((s.positive / total) * 100) : 0,
                negativePercent: total > 0 ? Math.round((s.negative / total) * 100) : 0,
                neutralPercent: total > 0 ? Math.round((s.neutral / total) * 100) : 0
            };
            return {
                product: productRows[0],
                distribution,
                timeline,
                keywords,
                averageRating: Math.round(parseFloat(s.avg_rating) * 10) / 10
            };
        }
        catch (error) {
            logger_1.logger.error('AnalyticsService.getProductAnalytics error:', error);
            throw error;
        }
    }
}
exports.AnalyticsService = AnalyticsService;
exports.analyticsService = new AnalyticsService();
//# sourceMappingURL=analyticsService.js.map