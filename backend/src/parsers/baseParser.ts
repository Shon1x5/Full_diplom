import axios from 'axios';
import * as cheerio from 'cheerio';
import { ParsedReview } from '../types';

export interface ProductInfo {
  name: string;
  externalId: string;
}

export abstract class BaseParser {
  protected marketplace: string;
  protected axiosInstance = axios.create({
    timeout: 10000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  constructor(marketplace: string) {
    this.marketplace = marketplace;
  }

  /**
   * Получение информации о продукте
   */
  abstract getProductInfo(url: string): Promise<ProductInfo>;

  /**
   * Получение общего количества отзывов
   */
  abstract getTotalReviews(url: string): Promise<number>;

  /**
   * Парсинг одной страницы отзывов
   */
  abstract parsePage(url: string, page: number): Promise<ParsedReview[]>;

  /**
   * Повторяет fn до maxAttempts раз при ошибке сети / 5xx
   */
  protected async withRetry<T>(
    fn: () => Promise<T>,
    maxAttempts = 3,
    delayMs = 1000
  ): Promise<T> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        const status = err?.response?.status;
        // Не повторяем на 4xx (кроме 429 Too Many Requests)
        if (status && status >= 400 && status < 500 && status !== 429) throw err;
        if (attempt < maxAttempts) {
          const wait = delayMs * attempt;
          await new Promise(r => setTimeout(r, wait));
        }
      }
    }
    throw lastError;
  }

  /**
   * Загрузка HTML страницы
   */
  protected async fetchHtml(url: string): Promise<string> {
    const response = await this.withRetry(() => this.axiosInstance.get(url));
    return response.data;
  }

  /**
   * Загрузка JSON с API
   */
  protected async fetchJson<T>(url: string): Promise<T> {
    const response = await this.withRetry(() => this.axiosInstance.get(url));
    return response.data;
  }

  /**
   * Парсинг даты из строки
   */
  protected parseDate(dateStr: string): Date | null {
    try {
      const date = new Date(dateStr);
      return isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  }

  /**
   * Очистка текста отзыва
   */
  protected cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ')
      .replace(/[^\p{L}\p{N}\s.!?,]/gu, '')
      .trim();
  }
}