// src/controllers/parsingController.ts
import { Request, Response, NextFunction } from 'express';
import { parserService, Marketplace } from '../services/parserService';
import { queries } from '../db/queries';
import { ApiError } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/httpResponse';

export class ParsingController {
  /**
   * POST /api/parsing/start
   * Тело: { productUrl, marketplace }
   */
  async startParsing(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { productUrl, marketplace } = req.body;
      const userId = req.user!.id;

      if (!productUrl || !marketplace) {
        throw new ApiError(400, 'Необходимо указать productUrl и marketplace');
      }

      const validMarketplaces: Marketplace[] = ['wildberries', 'ozon', 'yandex_market'];
      if (!validMarketplaces.includes(marketplace as Marketplace)) {
        throw new ApiError(400, `Поддерживаемые маркетплейсы: ${validMarketplaces.join(', ')}`);
      }

      const result = await parserService.startParsing(userId, productUrl, marketplace as Marketplace);
      sendSuccess(res, result, 'Парсинг запущен', 202);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/parsing/status/:taskId
   */
  async getTaskStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { taskId } = req.params;
      const task = await parserService.getTaskStatus(taskId);

      // Доступ только к своим задачам (или admin видит все)
      if (req.user!.role !== 'admin' && task.user_id !== req.user!.id) {
        throw new ApiError(403, 'Нет доступа к этой задаче');
      }

      sendSuccess(res, task);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/parsing/tasks — список задач текущего пользователя
   */
  async getUserTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const tasks = await parserService.getUserTasks(userId);
      sendSuccess(res, tasks);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/parsing/products — продукты текущего пользователя
   */
  async getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const products = await queries.getProductsByUserId(userId);
      sendSuccess(res, products);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/parsing/results/:productId — отзывы продукта
   */
  async getResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = parseInt(req.params.productId, 10);
      if (isNaN(productId)) throw new ApiError(400, 'Некорректный productId');

      const limitRaw  = parseInt(req.query.limit  as string, 10);
      const offsetRaw = parseInt(req.query.offset as string, 10);
      const limit  = (!isNaN(limitRaw)  && limitRaw  > 0) ? Math.min(limitRaw, 200) : 50;
      const offset = (!isNaN(offsetRaw) && offsetRaw >= 0) ? offsetRaw : 0;

      const validSentiments = ['positive', 'negative', 'neutral'];
      const sentiment = validSentiments.includes(req.query.sentiment as string)
        ? (req.query.sentiment as 'positive' | 'negative' | 'neutral')
        : undefined;

      const reviews = await queries.getReviewsByProductId(productId, {
        limit,
        offset,
        sentiment
      });

      const total = await queries.getReviewsCountByProductId(productId);

      sendSuccess(res, { reviews, total, limit, offset });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/parsing/products/:productId — удаление продукта
   */
  async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = parseInt(req.params.productId, 10);
      if (isNaN(productId)) throw new ApiError(400, 'Некорректный productId');

      const product = await queries.findProductById(productId);
      if (!product) throw new ApiError(404, 'Продукт не найден');

      if (req.user!.role !== 'admin' && product.user_id !== req.user!.id) {
        throw new ApiError(403, 'Нет доступа к этому продукту');
      }

      await queries.deleteProduct(productId);
      sendSuccess(res, { productId }, 'Продукт удалён');
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/parsing/tasks/:taskId — отмена задачи
   */
  async cancelTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { taskId } = req.params;
      const userId = req.user!.id;
      await parserService.cancelTask(taskId, userId);
      sendSuccess(res, { taskId }, 'Задача отменена');
    } catch (error) {
      next(error);
    }
  }
}

export const parsingController = new ParsingController();
