"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParserService = void 0;
const queries_1 = require("../db/queries");
const parsers_1 = require("../parsers");
const sentimentAnalyzer_1 = require("../nlp/sentimentAnalyzer");
const sockets_1 = require("../sockets");
class ParserService {
    /**
     * Запуск парсинга отзывов
     */
    static async startParsing(userId, productUrl, marketplace) {
        try {
            // 1. Создаем продукт в БД
            const product = await queries_1.dbQueries.createProduct(marketplace, productUrl, undefined, // productName - будет заполнено позже
            undefined // externalId - будет заполнено позже
            );
            // 2. Создаем задачу парсинга
            const task = await queries_1.dbQueries.createParsingTask(userId, product.id);
            // 3. Запускаем парсинг в фоне (не ждем)
            this.runParsing(task.id, product.id, productUrl, marketplace).catch(console.error);
            return task;
        }
        catch (error) {
            console.error('❌ Error starting parsing:', error);
            throw error;
        }
    }
    /**
     * Фоновый процесс парсинга
     */
    static async runParsing(taskId, productId, productUrl, marketplace) {
        try {
            // Обновляем статус - используем updateParsingTask вместо updateParsingTaskProgress
            await queries_1.dbQueries.updateParsingTask(taskId, {
                progress: 0,
                parsed_reviews: 0,
                status: 'running'
            });
            // Получаем парсер для маркетплейса
            const parser = (0, parsers_1.getParser)(marketplace);
            // Получаем информацию о продукте
            const productInfo = await parser.getProductInfo(productUrl);
            // Обновляем название продукта - используем правильный метод
            await queries_1.dbQueries.updateProduct(productId, {
                product_name: productInfo.name,
                product_external_id: productInfo.externalId
            });
            // Получаем общее количество отзывов
            const totalReviews = await parser.getTotalReviews(productUrl);
            // Обновляем задачу с общим количеством - используем updateParsingTask
            await queries_1.dbQueries.updateParsingTask(taskId, {
                total_reviews: totalReviews
            });
            // Пагинированный парсинг
            let page = 1;
            let parsedCount = 0;
            const pageSize = 20; // зависит от маркетплейса
            while (parsedCount < totalReviews) {
                // Парсим страницу
                const parsedReviews = await parser.parsePage(productUrl, page);
                // Сохраняем и анализируем каждый отзыв
                for (const pr of parsedReviews) {
                    await this.processReview(productId, pr);
                    parsedCount++;
                    // Обновляем прогресс каждые 10 отзывов
                    if (parsedCount % 10 === 0) {
                        const progress = Math.floor((parsedCount / totalReviews) * 100);
                        // Используем updateParsingTask
                        await queries_1.dbQueries.updateParsingTask(taskId, {
                            progress,
                            parsed_reviews: parsedCount
                        });
                        // Отправляем прогресс через Socket.IO
                        this.emitProgress(taskId, progress, parsedCount, totalReviews);
                    }
                }
                page++;
                // Небольшая задержка между запросами
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            // Завершаем задачу - используем updateParsingTask
            await queries_1.dbQueries.updateParsingTask(taskId, {
                progress: 100,
                parsed_reviews: totalReviews,
                status: 'completed'
            });
            this.emitComplete(taskId, productId, totalReviews);
        }
        catch (error) {
            console.error('❌ Parsing error:', error);
            // Обновляем статус на failed - используем updateParsingTask
            await queries_1.dbQueries.updateParsingTask(taskId, {
                status: 'failed',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            this.emitError(taskId, error instanceof Error ? error.message : 'Unknown error');
        }
    }
    /**
     * Обработка одного отзыва
     */
    static async processReview(productId, parsedReview) {
        try {
            // Анализ тональности
            const sentiment = await sentimentAnalyzer_1.SentimentAnalyzer.analyze(parsedReview.text);
            // Сохраняем в БД
            await queries_1.dbQueries.createReview({
                product_id: productId,
                author: parsedReview.author,
                rating: parsedReview.rating,
                text: parsedReview.text,
                review_date: parsedReview.date,
                sentiment: sentiment.label,
                sentiment_score: sentiment.score
            });
        }
        catch (error) {
            console.error('❌ Error processing review:', error);
        }
    }
    /**
     * Отправка прогресса через Socket.IO
     */
    static emitProgress(taskId, progress, parsed, total) {
        if (sockets_1.io) {
            sockets_1.io.emit(`task:${taskId}:progress`, {
                taskId,
                progress,
                parsedReviews: parsed,
                totalReviews: total,
                message: `Обработано ${parsed} из ${total} отзывов`
            });
        }
    }
    /**
     * Отправка завершения
     */
    static emitComplete(taskId, productId, total) {
        if (sockets_1.io) {
            sockets_1.io.emit(`task:${taskId}:completed`, {
                taskId,
                productId,
                totalReviews: total,
                message: 'Парсинг завершен'
            });
        }
    }
    /**
     * Отправка ошибки
     */
    static emitError(taskId, error) {
        if (sockets_1.io) {
            sockets_1.io.emit(`task:${taskId}:error`, {
                taskId,
                error,
                message: 'Ошибка парсинга'
            });
        }
    }
    /**
     * Получение статуса задачи
     */
    static async getTaskStatus(taskId) {
        return await queries_1.dbQueries.getParsingTaskById(taskId);
    }
    /**
     * Получение задач пользователя
     */
    static async getUserTasks(userId) {
        return await queries_1.dbQueries.getUserTasks(userId);
    }
}
exports.ParserService = ParserService;
//# sourceMappingURL=parserService.js.map