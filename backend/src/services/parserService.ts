// src/services/parserService.ts
import { v4 as uuidv4 } from 'uuid';
import { queries } from '../db/queries';
import { sentimentService } from './sentimentService';
import { logger } from '../utils/logger';
import { ApiError } from '../middleware/errorHandler';
import { getSocket } from '../sockets';
import { ParsedReview } from '../types';
import { invalidateUserAnalyticsCache } from '../controllers/analyticsController';
import { getParser } from '../parsers';

export type Marketplace = 'wildberries' | 'ozon' | 'yandex_market';

export interface ParsingResult {
  taskId: string;
  productId: number;
  reviewsCount: number;
  success: boolean;
  errors?: string[];
}

export class ParserService {
  /**
   * Запуск парсинга отзывов
   */
  async startParsing(
    userId: number,
    productUrl: string,
    marketplace: Marketplace
  ): Promise<{ taskId: string; message: string }> {
    this.validateUrl(productUrl, marketplace);

    const taskId = uuidv4();

    await queries.createParsingTask({
      id: taskId,
      user_id: userId,
      marketplace,
      product_url: productUrl,
      status: 'pending',
      progress: 0,
      created_at: new Date(),
      updated_at: new Date()
    });

    logger.info(`Создана задача парсинга: ${taskId} для ${marketplace}`);

    // Запускаем парсинг в фоне (не ждём)
    this.runParsing(taskId, userId, productUrl, marketplace).catch(err =>
      logger.error(`Ошибка фонового парсинга ${taskId}: ${err}`)
    );

    return { taskId, message: 'Парсинг запущен. Следите за прогрессом через WebSocket.' };
  }

  // ────────────────────────────────────────────────────────────────────────────

  private validateUrl(url: string, marketplace: Marketplace): void {
    const patterns: Record<Marketplace, RegExp> = {
      wildberries:  /wildberries\.ru/i,
      ozon:         /ozon\.ru/i,
      yandex_market:/yandex\.ru/i
    };
    if (!url.startsWith('http')) {
      throw new ApiError(400, 'URL должен начинаться с http:// или https://');
    }
    if (!patterns[marketplace].test(url)) {
      const examples: Record<Marketplace, string> = {
        wildberries:   'https://www.wildberries.ru/catalog/12345/detail.aspx',
        ozon:          'https://www.ozon.ru/product/name-12345/',
        yandex_market: 'https://market.yandex.ru/product--name/12345'
      };
      throw new ApiError(400, `Некорректный URL. Пример: ${examples[marketplace]}`);
    }
  }

  private async runParsing(
    taskId: string,
    userId: number,
    productUrl: string,
    marketplace: Marketplace
  ): Promise<void> {
    try {
      await queries.updateParsingTask(taskId, { status: 'running', progress: 0 });
      this.emitProgress(taskId, 0, 0, 0, 'Подготовка данных...');

      const parser = getParser(marketplace);

      this.emitProgress(taskId, 5, 0, 0, 'Получение информации о товаре...');
      const productInfo = await parser.getProductInfo(productUrl);
      const product = await this.getOrCreateProduct(
        productInfo.name,
        productInfo.externalId,
        marketplace,
        productUrl,
        userId
      );

      this.emitProgress(taskId, 10, 0, 0, 'Подсчёт отзывов...');
      const totalReviews = await parser.getTotalReviews(productUrl);
      await queries.updateParsingTask(taskId, { total_reviews: totalReviews });
      this.emitProgress(taskId, 15, 0, totalReviews, 'Загрузка отзывов...');

      let parsedCount = 0;
      const pageSize = 20;
      const totalPages = Math.max(1, Math.ceil(totalReviews / pageSize));

      for (let page = 1; page <= totalPages; page++) {
        const currentTask = await queries.getParsingTaskById(taskId);
        if (currentTask?.status === 'cancelled') {
          logger.info(`Задача ${taskId} была отменена`);
          return;
        }

        const reviews = await parser.parsePage(productUrl, page);
        if (!reviews.length) break;

        for (const review of reviews) {
          await this.processReview(product.id, review, marketplace);
          parsedCount++;
        }

        const progress = 15 + Math.floor((page / totalPages) * 85);
        this.emitProgress(taskId, progress, parsedCount, totalReviews, `Обработано ${parsedCount}/${totalReviews} отзывов...`);
        await queries.updateParsingTask(taskId, { progress, parsed_reviews: parsedCount });
      }

      await queries.updateParsingTask(taskId, {
        status: 'completed',
        progress: 100,
        parsed_reviews: parsedCount,
        total_reviews: totalReviews,
        completed_at: new Date()
      });

      await invalidateUserAnalyticsCache(userId);
      this.emitComplete(taskId, product.id, parsedCount);
      logger.info(`Задача ${taskId} завершена: ${parsedCount} отзывов`);

    } catch (error) {
      logger.error(`Ошибка задачи ${taskId}: ${error}`);
      await queries.updateParsingTask(taskId, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Неизвестная ошибка',
        completed_at: new Date()
      });
      this.emitError(taskId, error instanceof Error ? error.message : 'Неизвестная ошибка');
    }
  }

  // ────────────────────────────────────────────────────────────────────────────

  private async getOrCreateProduct(
    name: string,
    externalId: string,
    marketplace: Marketplace,
    url: string,
    userId: number
  ) {
    const existing = await queries.findProductByExternalId(externalId, marketplace);
    if (existing) return existing;

    return queries.createProduct({ name, external_id: externalId, marketplace, url, user_id: userId });
  }

  private async processReview(productId: number, review: ParsedReview, marketplace: string) {
    try {
      // Пропускаем дубликаты
      if (review.external_id) {
        const existing = await queries.findReviewByExternalId(review.external_id, marketplace);
        if (existing) return;
      }

      if (!review.text?.trim()) return;

      const sentiment = await sentimentService.analyzeReview(review.text);

      await queries.createReview({
        product_id:      productId,
        external_id:     review.external_id ?? null,
        marketplace,
        author:          review.author || 'Аноним',
        rating:          review.rating >= 1 && review.rating <= 5 ? review.rating : 3,
        text:            review.text,
        date:            review.date ?? new Date(),
        sentiment_score: sentiment.score,
        sentiment_label: sentiment.sentiment,
        pros:            review.pros ?? null,
        cons:            review.cons ?? null
      });
    } catch (err) {
      logger.error(`Ошибка сохранения отзыва: ${err}`);
    }
  }

  // ────────────────────────────────────────────────────────────────────────────

  private emitProgress(taskId: string, progress: number, parsed: number, total: number, message: string) {
    const io = getSocket();
    if (!io) return;
    const payload = { taskId, progress, parsedReviews: parsed, totalReviews: total, message, timestamp: new Date() };
    io.to(`task:${taskId}`).emit('parsing:progress', payload);
    io.emit(`task:${taskId}:progress`, payload);
  }

  private emitComplete(taskId: string, productId: number, total: number) {
    const io = getSocket();
    if (!io) return;
    const payload = { taskId, productId, totalReviews: total, message: 'Парсинг завершён', timestamp: new Date() };
    io.to(`task:${taskId}`).emit('parsing:completed', payload);
    io.emit(`task:${taskId}:completed`, payload);
  }

  private emitError(taskId: string, error: string) {
    const io = getSocket();
    if (!io) return;
    const payload = { taskId, error, message: 'Ошибка парсинга', timestamp: new Date() };
    io.to(`task:${taskId}`).emit('parsing:error', payload);
    io.emit(`task:${taskId}:error`, payload);
  }

  // ────────────────────────────────────────────────────────────────────────────

  async getTaskStatus(taskId: string) {
    const task = await queries.getParsingTaskById(taskId);
    if (!task) throw new ApiError(404, 'Задача не найдена');
    return task;
  }

  async getUserTasks(userId: number) {
    return queries.getUserTasks(userId);
  }

  async cancelTask(taskId: string, userId: number): Promise<void> {
    const task = await queries.getParsingTaskById(taskId);
    if (!task) throw new ApiError(404, 'Задача не найдена');
    if (task.user_id !== userId) throw new ApiError(403, 'Нет доступа к этой задаче');

    if (task.status === 'running' || task.status === 'pending') {
      await queries.updateParsingTask(taskId, { status: 'cancelled', completed_at: new Date() });
    }
  }
}

export const parserService = new ParserService();
