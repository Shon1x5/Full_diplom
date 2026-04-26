"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsController = exports.AnalyticsController = void 0;
const analyticsService_1 = require("../services/analyticsService");
const httpResponse_1 = require("../utils/httpResponse");
const redis_1 = require("../config/redis");
const logger_1 = require("../utils/logger");
const CACHE_TTL = 5 * 60; // 5 минут
async function getCached(key, fn) {
    try {
        const cached = await redis_1.redisClient.get(key);
        if (cached)
            return JSON.parse(cached);
    }
    catch {
        // Redis недоступен — не блокируем работу
    }
    const data = await fn();
    try {
        await redis_1.redisClient.setEx(key, CACHE_TTL, JSON.stringify(data));
    }
    catch (e) {
        logger_1.logger.warn('Redis cache write failed: ' + e);
    }
    return data;
}
class AnalyticsController {
    /**
     * GET /api/analytics/summary
     * Query: ?userId=<n>  (admin только)
     */
    async getSummary(req, res, next) {
        try {
            // Обычный пользователь видит только свои данные
            const parsedUserId = parseInt(req.query.userId, 10);
            const userId = req.user.role === 'admin'
                ? (req.query.userId && !isNaN(parsedUserId) ? parsedUserId : undefined)
                : req.user.id;
            const cacheKey = `analytics:summary:${userId ?? 'all'}`;
            const data = await getCached(cacheKey, () => analyticsService_1.analyticsService.getSummary(userId));
            (0, httpResponse_1.sendSuccess)(res, data);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/analytics/timeline
     * Query: ?productId=<n>&days=<30>&userId=<n>
     */
    async getTimeline(req, res, next) {
        try {
            const productId = req.query.productId ? parseInt(req.query.productId, 10) : undefined;
            const days = req.query.days ? parseInt(req.query.days, 10) : 30;
            const parsedUserIdTl = parseInt(req.query.userId, 10);
            const userId = req.user.role === 'admin'
                ? (req.query.userId && !isNaN(parsedUserIdTl) ? parsedUserIdTl : undefined)
                : req.user.id;
            const cacheKey = `analytics:timeline:${productId ?? 'all'}:${days}:${userId ?? 'all'}`;
            const data = await getCached(cacheKey, () => analyticsService_1.analyticsService.getTimeline(productId, days, userId));
            (0, httpResponse_1.sendSuccess)(res, data);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/analytics/keywords
     * Query: ?productId=<n>&limit=<20>
     */
    async getKeywords(req, res, next) {
        try {
            const productId = req.query.productId ? parseInt(req.query.productId, 10) : undefined;
            const limit = req.query.limit ? parseInt(req.query.limit, 10) : 20;
            const userId = req.user.role === 'admin' ? undefined : req.user.id;
            const cacheKey = `analytics:keywords:${productId ?? 'all'}:${limit}:${userId ?? 'all'}`;
            const data = await getCached(cacheKey, () => analyticsService_1.analyticsService.getKeywords(productId, limit, userId));
            (0, httpResponse_1.sendSuccess)(res, data);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/analytics/distribution
     * Распределение по маркетплейсам
     */
    async getDistribution(req, res, next) {
        try {
            const userId = req.user.role === 'admin' ? undefined : req.user.id;
            const cacheKey = `analytics:distribution:${userId ?? 'all'}`;
            const data = await getCached(cacheKey, () => analyticsService_1.analyticsService.getDistribution(userId));
            (0, httpResponse_1.sendSuccess)(res, data);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/analytics/product/:productId
     * Полная аналитика продукта
     */
    async getProductAnalytics(req, res, next) {
        try {
            const productId = parseInt(req.params.productId, 10);
            const cacheKey = `analytics:product:${productId}`;
            const data = await getCached(cacheKey, () => analyticsService_1.analyticsService.getProductAnalytics(productId));
            (0, httpResponse_1.sendSuccess)(res, data);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AnalyticsController = AnalyticsController;
exports.analyticsController = new AnalyticsController();
//# sourceMappingURL=analyticsController.js.map