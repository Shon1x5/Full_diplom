// src/services/parserService.ts
import { v4 as uuidv4 } from 'uuid';
import { queries } from '../db/queries';
import { sentimentService } from './sentimentService';
import { logger } from '../utils/logger';
import { ApiError } from '../middleware/errorHandler';
import { io } from '../sockets'; // это мы создадим позже

// Типы для парсеров
export type Marketplace = 'wildberries' | 'ozon' | 'yandex_market';

export interface ParsedReview {
  author: string;
  rating: number;
  text: string;
  date: Date;
  pros?: string | null;
  cons?: string | null;
  external_id?: string;
}

export interface ProductInfo {
  name: string;
  brand?: string;
  externalId: string;
  marketplace: Marketplace;
  url: string;
}

export interface ParsingResult {
  taskId: string;
  productId: number;
  reviewsCount: number;
  success: boolean;
  errors?: string[];
}

// Интерфейс для парсера конкретного маркетплейса
export interface MarketplaceParser {
  getProductInfo(url: string): Promise<ProductInfo>;
  getTotalReviews(url: string): Promise<number>;
  parsePage(url: string, page: number): Promise<ParsedReview[]>;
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
    try {
      // Валидируем URL
      this.validateUrl(productUrl, marketplace);

      // Создаем задачу парсинга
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

      // Запускаем парсинг в фоне (не ждем)
      this.runParsing(taskId, userId, productUrl, marketplace).catch(error => {
        logger.error(`Ошибка в фоновом парсинге задачи ${taskId}: ${error}`);
      });

      return {
        taskId,
        message: 'Парсинг запущен. Следите за прогрессом через WebSocket.'
      };
    } catch (error) {
      logger.error(`Ошибка при запуске парсинга: ${error}`);
      throw error;
    }
  }

  /**
   * Валидация URL в зависимости от маркетплейса
   */
  private validateUrl(url: string, marketplace: Marketplace): void {
    const patterns = {
      wildberries: /wildberries\.ru\/catalog\/\d+\/detail\.aspx|wb\.ru\/product\/\d+/i,
      ozon: /ozon\.ru\/product\/[\w-]+-\d+/i,
      yandex_market: /market\.yandex\.ru\/product\/\d+/i
    };

    const pattern = patterns[marketplace];
    if (!pattern || !pattern.test(url)) {
      throw new ApiError(400, `Некорректный URL для маркетплейса ${marketplace}`);
    }
  }

  /**
   * Получение парсера для конкретного маркетплейса
   */
  private getParser(marketplace: Marketplace): MarketplaceParser {
    switch (marketplace) {
      case 'wildberries':
        return new WildberriesParser();
      case 'ozon':
        return new OzonParser();
      case 'yandex_market':
        return new YandexMarketParser();
      default:
        throw new ApiError(400, `Неподдерживаемый маркетплейс: ${marketplace}`);
    }
  }

  /**
   * Фоновый процесс парсинга
   */
  private async runParsing(
    taskId: string,
    userId: number,
    productUrl: string,
    marketplace: Marketplace
  ) {
    let productId: number | null = null;
    
    try {
      // Обновляем статус задачи
      await queries.updateParsingTask(taskId, {
        status: 'running',
        progress: 0,
        updated_at: new Date()
      });

      this.emitProgress(taskId, 0, 0, 0, 'Инициализация парсинга...');

      // Получаем парсер для маркетплейса
      const parser = this.getParser(marketplace);
      
      // Получаем информацию о продукте
      this.emitProgress(taskId, 5, 0, 0, 'Получение информации о товаре...');
      const productInfo = await parser.getProductInfo(productUrl);
      
      // Создаем или получаем продукт в БД
      const product = await this.getOrCreateProduct(productInfo, userId);
      productId = product.id;

      // Получаем общее количество отзывов
      this.emitProgress(taskId, 10, 0, 0, 'Подсчет отзывов...');
      const totalReviews = await parser.getTotalReviews(productUrl);
      
      if (totalReviews === 0) {
        await queries.updateParsingTask(taskId, {
          status: 'completed',
          progress: 100,
          parsed_reviews: 0,
          total_reviews: 0,
          completed_at: new Date(),
          updated_at: new Date()
        });
        
        this.emitComplete(taskId, product.id, 0);
        return;
      }

      // Обновляем задачу с общим количеством
      await queries.updateParsingTask(taskId, {
        total_reviews: totalReviews,
        updated_at: new Date()
      });

      // Пагинированный парсинг
      let page = 1;
      let parsedCount = 0;
      const pageSize = 20; // будет зависеть от парсера
      const maxPages = Math.ceil(totalReviews / pageSize);

      while (parsedCount < totalReviews) {
        // Обновляем статус
        const progress = 10 + Math.floor((parsedCount / totalReviews) * 90);
        
        this.emitProgress(
          taskId, 
          progress, 
          parsedCount, 
          totalReviews, 
          `Парсинг страницы ${page}/${maxPages}...`
        );

        try {
          // Парсим страницу
          const parsedReviews = await parser.parsePage(productUrl, page);
          
          // Сохраняем и анализируем каждый отзыв
          for (const review of parsedReviews) {
            await this.processReview(product.id, review, taskId);
            parsedCount++;
          }

          // Обновляем прогресс в БД
          await queries.updateParsingTask(taskId, {
            progress,
            parsed_reviews: parsedCount,
            updated_at: new Date()
          });

          page++;
          
          // Небольшая задержка между запросами
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (pageError) {
          logger.error(`Ошибка при парсинге страницы ${page} задачи ${taskId}: ${pageError}`);
          // Продолжаем со следующей страницей
          page++;
        }
      }

      // Завершаем задачу
      await queries.updateParsingTask(taskId, {
        progress: 100,
        parsed_reviews: totalReviews,
        status: 'completed',
        completed_at: new Date(),
        updated_at: new Date()
      });

      this.emitComplete(taskId, product.id, totalReviews);
      
      logger.info(`Задача ${taskId} успешно завершена: обработано ${totalReviews} отзывов`);

    } catch (error) {
      logger.error(`Ошибка в задаче парсинга ${taskId}: ${error}`);
      
      // Обновляем статус на failed
      await queries.updateParsingTask(taskId, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Неизвестная ошибка',
        completed_at: new Date(),
        updated_at: new Date()
      });
      
      this.emitError(taskId, error instanceof Error ? error.message : 'Неизвестная ошибка');
    }
  }

  /**
   * Получение или создание продукта
   */
  private async getOrCreateProduct(productInfo: ProductInfo, userId: number) {
    try {
      // Пытаемся найти продукт по external_id
      const existingProduct = await queries.findProductByExternalId(
        productInfo.externalId, 
        productInfo.marketplace
      );
      
      if (existingProduct) {
        return existingProduct;
      }

      // Создаем новый продукт
      return await queries.createProduct({
        name: productInfo.name,
        brand: productInfo.brand,
        external_id: productInfo.externalId,
        marketplace: productInfo.marketplace,
        url: productInfo.url,
        user_id: userId
      });
    } catch (error) {
      logger.error(`Ошибка при создании продукта: ${error}`);
      throw new ApiError(500, 'Не удалось создать продукт');
    }
  }

  /**
   * Обработка одного отзыва
   */
  private async processReview(productId: number, review: ParsedReview, taskId: string) {
    try {
      // Проверяем дубликат по external_id (если есть)
      if (review.external_id) {
        const existing = await queries.findReviewByExternalId(review.external_id, 'any');
        if (existing) return;
      }

      // Анализ тональности с помощью нашего сервиса
      const sentiment = await sentimentService.analyzeReview(review.text);
      
      // Сохраняем отзыв в БД
      await queries.createReview({
        product_id: productId,
        external_id: review.external_id || null,
        marketplace: 'unknown', // будет определено из контекста
        author: review.author || 'Аноним',
        rating: review.rating || 0,
        text: review.text,
        date: review.date || new Date(),
        sentiment_score: sentiment.score,
        sentiment_label: sentiment.sentiment,
        pros: review.pros || null,
        cons: review.cons || null
      });

    } catch (error) {
      logger.error(`Ошибка при обработке отзыва: ${error}`);
      // Не прерываем процесс из-за одного отзыва
    }
  }

  /**
   * Отправка прогресса через Socket.IO
   */
  private emitProgress(
    taskId: string, 
    progress: number, 
    parsed: number, 
    total: number,
    message: string
  ) {
    if (io) {
      io.emit(`task:${taskId}:progress`, {
        taskId,
        progress,
        parsedReviews: parsed,
        totalReviews: total,
        message,
        timestamp: new Date()
      });
    }
  }

  /**
   * Отправка завершения
   */
  private emitComplete(taskId: string, productId: number, total: number) {
    if (io) {
      io.emit(`task:${taskId}:completed`, {
        taskId,
        productId,
        totalReviews: total,
        message: 'Парсинг успешно завершен',
        timestamp: new Date()
      });
    }
  }

  /**
   * Отправка ошибки
   */
  private emitError(taskId: string, error: string) {
    if (io) {
      io.emit(`task:${taskId}:error`, {
        taskId,
        error,
        message: 'Ошибка при парсинге',
        timestamp: new Date()
      });
    }
  }

  /**
   * Получение статуса задачи
   */
  async getTaskStatus(taskId: string): Promise<any> {
    const task = await queries.getParsingTaskById(taskId);
    if (!task) {
      throw new ApiError(404, 'Задача не найдена');
    }
    return task;
  }

  /**
   * Получение задач пользователя
   */
  async getUserTasks(userId: number): Promise<any[]> {
    return await queries.getUserTasks(userId);
  }

  /**
   * Отмена задачи
   */
  async cancelTask(taskId: string, userId: number): Promise<void> {
    const task = await queries.getParsingTaskById(taskId);
    
    if (!task) {
      throw new ApiError(404, 'Задача не найдена');
    }
    
    if (task.user_id !== userId) {
      throw new ApiError(403, 'Нет доступа к этой задаче');
    }
    
    if (task.status === 'running' || task.status === 'pending') {
      await queries.updateParsingTask(taskId, {
        status: 'cancelled',
        completed_at: new Date(),
        updated_at: new Date()
      });
      
      this.emitProgress(taskId, task.progress, task.parsed_reviews, task.total_reviews, 'Задача отменена');
    }
  }
}

// ============================================
// Реализации парсеров для конкретных маркетплейсов
// ============================================

class WildberriesParser implements MarketplaceParser {
  async getProductInfo(url: string): Promise<ProductInfo> {
    // TODO: Реализовать получение информации о товаре с Wildberries
    // Использовать axios + cheerio
    return {
      name: 'Название товара',
      externalId: '123456',
      marketplace: 'wildberries',
      url
    };
  }

  async getTotalReviews(url: string): Promise<number> {
    // TODO: Реализовать подсчет отзывов
    return 100;
  }

  async parsePage(url: string, page: number): Promise<ParsedReview[]> {
    // TODO: Реализовать парсинг страницы отзывов
    return [];
  }
}

class OzonParser implements MarketplaceParser {
  async getProductInfo(url: string): Promise<ProductInfo> {
    // TODO: Реализовать получение информации о товаре с Ozon
    return {
      name: 'Название товара',
      externalId: '123456',
      marketplace: 'ozon',
      url
    };
  }

  async getTotalReviews(url: string): Promise<number> {
    // TODO: Реализовать подсчет отзывов
    return 100;
  }

  async parsePage(url: string, page: number): Promise<ParsedReview[]> {
    // TODO: Реализовать парсинг страницы отзывов
    return [];
  }
}

class YandexMarketParser implements MarketplaceParser {
  async getProductInfo(url: string): Promise<ProductInfo> {
    // TODO: Реализовать получение информации о товаре с Яндекс.Маркет
    return {
      name: 'Название товара',
      externalId: '123456',
      marketplace: 'yandex_market',
      url
    };
  }

  async getTotalReviews(url: string): Promise<number> {
    // TODO: Реализовать подсчет отзывов
    return 100;
  }

  async parsePage(url: string, page: number): Promise<ParsedReview[]> {
    // TODO: Реализовать парсинг страницы отзывов
    return [];
  }
}

export const parserService = new ParserService();