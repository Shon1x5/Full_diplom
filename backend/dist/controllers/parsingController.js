"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsingController = exports.ParsingController = void 0;
const parserService_1 = require("../services/parserService");
const queries_1 = require("../db/queries");
const errorHandler_1 = require("../middleware/errorHandler");
const httpResponse_1 = require("../utils/httpResponse");
class ParsingController {
    /**
     * POST /api/parsing/start
     * Тело: { productUrl, marketplace }
     */
    async startParsing(req, res, next) {
        try {
            const { productUrl, marketplace } = req.body;
            const userId = req.user.id;
            if (!productUrl || !marketplace) {
                throw new errorHandler_1.ApiError(400, 'Необходимо указать productUrl и marketplace');
            }
            const validMarketplaces = ['wildberries', 'ozon', 'yandex_market'];
            if (!validMarketplaces.includes(marketplace)) {
                throw new errorHandler_1.ApiError(400, `Поддерживаемые маркетплейсы: ${validMarketplaces.join(', ')}`);
            }
            const result = await parserService_1.parserService.startParsing(userId, productUrl, marketplace);
            (0, httpResponse_1.sendSuccess)(res, result, 'Парсинг запущен', 202);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/parsing/status/:taskId
     */
    async getTaskStatus(req, res, next) {
        try {
            const { taskId } = req.params;
            const task = await parserService_1.parserService.getTaskStatus(taskId);
            // Доступ только к своим задачам (или admin видит все)
            if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
                throw new errorHandler_1.ApiError(403, 'Нет доступа к этой задаче');
            }
            (0, httpResponse_1.sendSuccess)(res, task);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/parsing/tasks — список задач текущего пользователя
     */
    async getUserTasks(req, res, next) {
        try {
            const userId = req.user.id;
            const tasks = await parserService_1.parserService.getUserTasks(userId);
            (0, httpResponse_1.sendSuccess)(res, tasks);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/parsing/products — продукты текущего пользователя
     */
    async getProducts(req, res, next) {
        try {
            const userId = req.user.id;
            const products = await queries_1.queries.getProductsByUserId(userId);
            (0, httpResponse_1.sendSuccess)(res, products);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/parsing/results/:productId — отзывы продукта
     */
    async getResults(req, res, next) {
        try {
            const productId = parseInt(req.params.productId, 10);
            if (isNaN(productId))
                throw new errorHandler_1.ApiError(400, 'Некорректный productId');
            const limitRaw = parseInt(req.query.limit, 10);
            const offsetRaw = parseInt(req.query.offset, 10);
            const limit = (!isNaN(limitRaw) && limitRaw > 0) ? Math.min(limitRaw, 200) : 50;
            const offset = (!isNaN(offsetRaw) && offsetRaw >= 0) ? offsetRaw : 0;
            const validSentiments = ['positive', 'negative', 'neutral'];
            const sentiment = validSentiments.includes(req.query.sentiment)
                ? req.query.sentiment
                : undefined;
            const reviews = await queries_1.queries.getReviewsByProductId(productId, {
                limit,
                offset,
                sentiment
            });
            const total = await queries_1.queries.getReviewsCountByProductId(productId);
            (0, httpResponse_1.sendSuccess)(res, { reviews, total, limit, offset });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /api/parsing/products/:productId — удаление продукта
     */
    async deleteProduct(req, res, next) {
        try {
            const productId = parseInt(req.params.productId, 10);
            if (isNaN(productId))
                throw new errorHandler_1.ApiError(400, 'Некорректный productId');
            const product = await queries_1.queries.findProductById(productId);
            if (!product)
                throw new errorHandler_1.ApiError(404, 'Продукт не найден');
            if (req.user.role !== 'admin' && product.user_id !== req.user.id) {
                throw new errorHandler_1.ApiError(403, 'Нет доступа к этому продукту');
            }
            await queries_1.queries.deleteProduct(productId);
            (0, httpResponse_1.sendSuccess)(res, { productId }, 'Продукт удалён');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /api/parsing/tasks/:taskId — отмена задачи
     */
    async cancelTask(req, res, next) {
        try {
            const { taskId } = req.params;
            const userId = req.user.id;
            await parserService_1.parserService.cancelTask(taskId, userId);
            (0, httpResponse_1.sendSuccess)(res, { taskId }, 'Задача отменена');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ParsingController = ParsingController;
exports.parsingController = new ParsingController();
//# sourceMappingURL=parsingController.js.map