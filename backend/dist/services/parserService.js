"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parserService = exports.ParserService = void 0;
// src/services/parserService.ts
const uuid_1 = require("uuid");
const queries_1 = require("../db/queries");
const sentimentService_1 = require("./sentimentService");
const logger_1 = require("../utils/logger");
const errorHandler_1 = require("../middleware/errorHandler");
const sockets_1 = require("../sockets");
const parsers_1 = require("../parsers"); // ← реальные парсеры
class ParserService {
    /**
     * Запуск парсинга отзывов
     */
    async startParsing(userId, productUrl, marketplace) {
        this.validateUrl(productUrl, marketplace);
        const taskId = (0, uuid_1.v4)();
        await queries_1.queries.createParsingTask({
            id: taskId,
            user_id: userId,
            marketplace,
            product_url: productUrl,
            status: 'pending',
            progress: 0,
            created_at: new Date(),
            updated_at: new Date()
        });
        logger_1.logger.info(`Создана задача парсинга: ${taskId} для ${marketplace}`);
        // Запускаем парсинг в фоне (не ждём)
        this.runParsing(taskId, userId, productUrl, marketplace).catch(err => logger_1.logger.error(`Ошибка фонового парсинга ${taskId}: ${err}`));
        return { taskId, message: 'Парсинг запущен. Следите за прогрессом через WebSocket.' };
    }
    // ────────────────────────────────────────────────────────────────────────────
    validateUrl(url, marketplace) {
        const patterns = {
            wildberries: /wildberries\.ru/i,
            ozon: /ozon\.ru/i,
            yandex_market: /yandex\.ru/i
        };
        if (!url.startsWith('http')) {
            throw new errorHandler_1.ApiError(400, 'URL должен начинаться с http:// или https://');
        }
        if (!patterns[marketplace].test(url)) {
            const examples = {
                wildberries: 'https://www.wildberries.ru/catalog/12345/detail.aspx',
                ozon: 'https://www.ozon.ru/product/name-12345/',
                yandex_market: 'https://market.yandex.ru/product--name/12345'
            };
            throw new errorHandler_1.ApiError(400, `Некорректный URL. Пример: ${examples[marketplace]}`);
        }
    }
    /** Получаем реальный парсер маркетплейса */
    getMarketplaceParser(marketplace) {
        // parsers/index.ts ожидает 'wildberries' | 'ozon' | 'yandex'
        const key = marketplace === 'yandex_market' ? 'yandex' : marketplace;
        return (0, parsers_1.getParser)(key);
    }
    // ────────────────────────────────────────────────────────────────────────────
    async runParsing(taskId, userId, productUrl, marketplace) {
        try {
            await queries_1.queries.updateParsingTask(taskId, { status: 'running', progress: 0 });
            this.emitProgress(taskId, 0, 0, 0, 'Инициализация парсинга...');
            const parser = this.getMarketplaceParser(marketplace);
            // Получаем информацию о продукте
            this.emitProgress(taskId, 5, 0, 0, 'Получение информации о товаре...');
            const productInfo = await parser.getProductInfo(productUrl);
            // Создаём или получаем продукт в БД
            const product = await this.getOrCreateProduct(productInfo.name, productInfo.externalId, marketplace, productUrl, userId);
            // Считаем отзывы
            this.emitProgress(taskId, 10, 0, 0, 'Подсчёт отзывов...');
            const totalReviews = await parser.getTotalReviews(productUrl);
            if (totalReviews === 0) {
                await queries_1.queries.updateParsingTask(taskId, {
                    status: 'completed',
                    progress: 100,
                    parsed_reviews: 0,
                    total_reviews: 0,
                    completed_at: new Date()
                });
                this.emitComplete(taskId, product.id, 0);
                return;
            }
            await queries_1.queries.updateParsingTask(taskId, { total_reviews: totalReviews });
            // Пагинированный парсинг
            const PAGE_SIZE = 20;
            const maxPages = Math.ceil(totalReviews / PAGE_SIZE);
            let parsedCount = 0;
            for (let page = 1; page <= maxPages; page++) {
                // Проверяем не была ли задача отменена
                const currentTask = await queries_1.queries.getParsingTaskById(taskId);
                if (currentTask?.status === 'cancelled') {
                    logger_1.logger.info(`Задача ${taskId} была отменена, прерываем парсинг`);
                    return;
                }
                const progress = 10 + Math.floor((parsedCount / totalReviews) * 90);
                this.emitProgress(taskId, progress, parsedCount, totalReviews, `Страница ${page}/${maxPages}...`);
                try {
                    const reviews = await parser.parsePage(productUrl, page);
                    for (const review of reviews) {
                        await this.processReview(product.id, review, marketplace);
                        parsedCount++;
                    }
                    await queries_1.queries.updateParsingTask(taskId, { progress, parsed_reviews: parsedCount });
                    // Пауза между запросами — защита от блокировки
                    await new Promise(r => setTimeout(r, 800));
                }
                catch (pageErr) {
                    logger_1.logger.warn(`Ошибка страницы ${page} задачи ${taskId}: ${pageErr}`);
                }
            }
            await queries_1.queries.updateParsingTask(taskId, {
                status: 'completed',
                progress: 100,
                parsed_reviews: parsedCount,
                total_reviews: totalReviews,
                completed_at: new Date()
            });
            this.emitComplete(taskId, product.id, parsedCount);
            logger_1.logger.info(`Задача ${taskId} завершена: ${parsedCount} отзывов`);
        }
        catch (error) {
            logger_1.logger.error(`Ошибка задачи ${taskId}: ${error}`);
            await queries_1.queries.updateParsingTask(taskId, {
                status: 'failed',
                error: error instanceof Error ? error.message : 'Неизвестная ошибка',
                completed_at: new Date()
            });
            this.emitError(taskId, error instanceof Error ? error.message : 'Неизвестная ошибка');
        }
    }
    // ────────────────────────────────────────────────────────────────────────────
    async getOrCreateProduct(name, externalId, marketplace, url, userId) {
        const existing = await queries_1.queries.findProductByExternalId(externalId, marketplace);
        if (existing)
            return existing;
        return queries_1.queries.createProduct({ name, external_id: externalId, marketplace, url, user_id: userId });
    }
    async processReview(productId, review, marketplace) {
        try {
            // Пропускаем дубликаты
            if (review.external_id) {
                const existing = await queries_1.queries.findReviewByExternalId(review.external_id, marketplace);
                if (existing)
                    return;
            }
            if (!review.text?.trim())
                return;
            const sentiment = await sentimentService_1.sentimentService.analyzeReview(review.text);
            await queries_1.queries.createReview({
                product_id: productId,
                external_id: review.external_id ?? null,
                marketplace,
                author: review.author || 'Аноним',
                rating: review.rating >= 1 && review.rating <= 5 ? review.rating : 3,
                text: review.text,
                date: review.date ?? new Date(),
                sentiment_score: sentiment.score,
                sentiment_label: sentiment.sentiment,
                pros: review.pros ?? null,
                cons: review.cons ?? null
            });
        }
        catch (err) {
            logger_1.logger.error(`Ошибка сохранения отзыва: ${err}`);
        }
    }
    // ────────────────────────────────────────────────────────────────────────────
    emitProgress(taskId, progress, parsed, total, message) {
        const io = (0, sockets_1.getSocket)();
        if (!io)
            return;
        const payload = { taskId, progress, parsedReviews: parsed, totalReviews: total, message, timestamp: new Date() };
        io.to(`task:${taskId}`).emit('parsing:progress', payload);
        io.emit(`task:${taskId}:progress`, payload);
    }
    emitComplete(taskId, productId, total) {
        const io = (0, sockets_1.getSocket)();
        if (!io)
            return;
        const payload = { taskId, productId, totalReviews: total, message: 'Парсинг завершён', timestamp: new Date() };
        io.to(`task:${taskId}`).emit('parsing:completed', payload);
        io.emit(`task:${taskId}:completed`, payload);
    }
    emitError(taskId, error) {
        const io = (0, sockets_1.getSocket)();
        if (!io)
            return;
        const payload = { taskId, error, message: 'Ошибка парсинга', timestamp: new Date() };
        io.to(`task:${taskId}`).emit('parsing:error', payload);
        io.emit(`task:${taskId}:error`, payload);
    }
    // ────────────────────────────────────────────────────────────────────────────
    async getTaskStatus(taskId) {
        const task = await queries_1.queries.getParsingTaskById(taskId);
        if (!task)
            throw new errorHandler_1.ApiError(404, 'Задача не найдена');
        return task;
    }
    async getUserTasks(userId) {
        return queries_1.queries.getUserTasks(userId);
    }
    async cancelTask(taskId, userId) {
        const task = await queries_1.queries.getParsingTaskById(taskId);
        if (!task)
            throw new errorHandler_1.ApiError(404, 'Задача не найдена');
        if (task.user_id !== userId)
            throw new errorHandler_1.ApiError(403, 'Нет доступа к этой задаче');
        if (task.status === 'running' || task.status === 'pending') {
            await queries_1.queries.updateParsingTask(taskId, { status: 'cancelled', completed_at: new Date() });
        }
    }
}
exports.ParserService = ParserService;
exports.parserService = new ParserService();
//# sourceMappingURL=parserService.js.map