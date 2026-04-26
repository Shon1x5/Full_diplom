import * as cheerio from 'cheerio';
import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';

export class OzonParser extends BaseParser {
  constructor() {
    super('ozon');
  }

  private extractProductId(url: string): string | null {
    // Поддерживаем форматы:
    // /product/name-123456/  или  /product/123456/
    const match = url.match(/\/product\/(?:[^/]+-)?(\d+)\/?/);
    return match ? match[1] : null;
  }

  async getProductInfo(url: string): Promise<ProductInfo> {
    const productId = this.extractProductId(url);
    if (!productId) throw new Error('Invalid OZON URL. Ожидается: https://www.ozon.ru/product/name-123456/');

    try {
      // Пробуем получить название через entrypoint API
      const apiUrl = `https://www.ozon.ru/api/entrypoint-api.bx/page/json/v2?url=/product/${productId}/`;
      const data = await this.fetchJson<any>(apiUrl);

      const name = data?.widgetStates
        ? this.extractOzonProductName(data.widgetStates)
        : null;

      return {
        name: name || `Товар Ozon #${productId}`,
        externalId: productId
      };
    } catch {
      return { name: `Товар Ozon #${productId}`, externalId: productId };
    }
  }

  private extractOzonProductName(widgetStates: Record<string, string>): string | null {
    try {
      for (const key of Object.keys(widgetStates)) {
        if (key.startsWith('webProductHeading')) {
          const state = JSON.parse(widgetStates[key]);
          if (state?.title) return state.title;
        }
      }
    } catch { /* ignore */ }
    return null;
  }

  async getTotalReviews(url: string): Promise<number> {
    const productId = this.extractProductId(url);
    if (!productId) return 0;

    try {
      const apiUrl = `https://www.ozon.ru/api/entrypoint-api.bx/page/json/v2?url=/product/${productId}/reviews/`;
      const data = await this.fetchJson<any>(apiUrl);

      if (data?.widgetStates) {
        for (const key of Object.keys(data.widgetStates)) {
          if (key.startsWith('webReviewProductScore')) {
            const state = JSON.parse(data.widgetStates[key]);
            if (state?.reviewsCount) return parseInt(state.reviewsCount) || 0;
          }
        }
      }
      return 0;
    } catch {
      return 0;
    }
  }

  async parsePage(url: string, page: number): Promise<ParsedReview[]> {
    const productId = this.extractProductId(url);
    if (!productId) return [];

    try {
      const apiUrl = `https://www.ozon.ru/api/entrypoint-api.bx/page/json/v2?url=/product/${productId}/reviews/?page=${page}`;
      const data = await this.fetchJson<any>(apiUrl);

      if (!data?.widgetStates) return [];

      for (const key of Object.keys(data.widgetStates)) {
        if (key.startsWith('webListReviews')) {
          const state = JSON.parse(data.widgetStates[key]);
          const reviews: any[] = state?.reviews || [];
          return reviews.map(r => ({
            author:  r.author?.name || 'Аноним',
            rating:  parseInt(r.score) || 5,
            text:    this.cleanText(r.content || r.text || ''),
            date:    r.publishedAt ? this.parseDate(r.publishedAt) : null,
            pros:    r.advantages || null,
            cons:    r.disadvantages || null,
            external_id: String(r.id || '')
          }));
        }
      }
      return [];
    } catch (err) {
      console.warn(`Ozon page ${page} error:`, (err as Error).message);
      return [];
    }
  }
}
