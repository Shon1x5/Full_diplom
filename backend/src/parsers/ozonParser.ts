import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';

interface OzonReview {
  author: {
    name: string;
  };
  text: string;
  rating: number;
  date: string;
}

export class OzonParser extends BaseParser {
  constructor() {
    super('ozon');
  }

  /**
   * Извлечение ID продукта из URL
   */
  private extractProductId(url: string): string | null {
    const match = url.match(/\/product\/[^/]+-(\d+)\//);
    return match ? match[1] : null;
  }

  /**
   * Получение информации о продукте
   */
  async getProductInfo(url: string): Promise<ProductInfo> {
    const productId = this.extractProductId(url);
    if (!productId) {
      throw new Error('Invalid OZON URL');
    }

    try {
      const html = await this.fetchHtml(url);
      const cheerio = require('cheerio');
      const $ = cheerio.load(html);
      
      // Поиск названия товара
      let productName = $('h1[data-widget="webProductHeading"]').text().trim();
      if (!productName) {
        productName = $('h1').first().text().trim();
      }

      return {
        name: productName || 'Неизвестный товар',
        externalId: productId
      };
    } catch (error) {
      console.error('Error fetching product info:', error);
      return {
        name: 'Неизвестный товар',
        externalId: productId
      };
    }
  }

  /**
   * Получение общего количества отзывов
   */
  async getTotalReviews(url: string): Promise<number> {
    try {
      const html = await this.fetchHtml(url);
      const cheerio = require('cheerio');
      const $ = cheerio.load(html);
      
      // Поиск элемента с количеством отзывов
      const reviewsText = $('a[href*="reviews"] span').text();
      const match = reviewsText.match(/(\d+)/);
      
      return match ? parseInt(match[1]) : 0;
    } catch (error) {
      console.error('Error getting total reviews:', error);
      return 0;
    }
  }

  /**
   * Парсинг одной страницы отзывов
   */
  async parsePage(url: string, page: number): Promise<ParsedReview[]> {
    const productId = this.extractProductId(url);
    if (!productId) return [];

    try {
      // OZON использует API для подгрузки отзывов
      const apiUrl = `https://api.ozon.ru/composer-api.bx/page/json/v2?url=/product/reviews/list&params={"productId":${productId},"page":${page}}`;
      
      const response = await this.fetchJson<any>(apiUrl);
      
      // Парсим JSON ответ (структура может меняться)
      const reviews = this.extractReviewsFromOzonResponse(response);
      
      return reviews.map(review => ({
        author: review.author?.name || 'Аноним',
        rating: review.rating,
        text: this.cleanText(review.text || ''),
        date: review.date ? this.parseDate(review.date) : null
      }));

    } catch (error) {
      console.error(`Error parsing page ${page}:`, error);
      return [];
    }
  }

  /**
   * Извлечение отзывов из ответа OZON API
   */
  private extractReviewsFromOzonResponse(response: any): OzonReview[] {
    try {
      // Путь к данным может отличаться, пробуем разные варианты
      return response?.reviews || 
             response?.data?.reviews || 
             response?.result?.reviews || 
             [];
    } catch {
      return [];
    }
  }
}