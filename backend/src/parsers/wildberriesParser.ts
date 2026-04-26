import { BaseParser, ProductInfo } from './baseParser';
import { ParsedReview } from '../types';

interface WBFeedback {
  id: number;
  text: string;
  createdDate: string;
  productValuation: number;
  wbUserDetails?: { name?: string };
  userName?: string;
}

interface WBFeedbacksResponse {
  feedbacks: WBFeedback[];
}

interface WBCardProduct {
  id: number;
  root: number;
  name: string;
}

interface WBCardResponse {
  data?: {
    products?: WBCardProduct[];
  };
}

export class WildberriesParser extends BaseParser {
  constructor() {
    super('wildberries');
  }

  private extractNmId(url: string): string | null {
    const match = url.match(/\/catalog\/(\d+)/);
    return match ? match[1] : null;
  }

  /**
   * Получаем imtId (root) по nmId через card API
   */
  private async getImtId(nmId: string): Promise<string | null> {
    try {
      const apiUrl = `https://card.wb.ru/cards/v1/detail?appType=1&curr=rub&dest=-1257786&nm=${nmId}`;
      const data = await this.fetchJson<WBCardResponse>(apiUrl);
      const product = data?.data?.products?.[0];
      return product?.root ? String(product.root) : null;
    } catch {
      return null;
    }
  }

  async getProductInfo(url: string): Promise<ProductInfo> {
    const nmId = this.extractNmId(url);
    if (!nmId) throw new Error('Invalid Wildberries URL');

    try {
      const apiUrl = `https://card.wb.ru/cards/v1/detail?appType=1&curr=rub&dest=-1257786&nm=${nmId}`;
      const data = await this.fetchJson<WBCardResponse>(apiUrl);
      const product = data?.data?.products?.[0];

      return {
        name: product?.name || 'Неизвестный товар',
        externalId: nmId
      };
    } catch {
      return { name: 'Неизвестный товар', externalId: nmId };
    }
  }

  async getTotalReviews(url: string): Promise<number> {
    const nmId = this.extractNmId(url);
    if (!nmId) return 0;

    try {
      const imtId = await this.getImtId(nmId);
      if (!imtId) return 0;

      const apiUrl = `https://feedbacks2.wb.ru/feedbacks/v1/${imtId}?skip=0&take=1`;
      const data = await this.fetchJson<any>(apiUrl);
      // feedbackCount — все отзывы; feedbackCountWithPhoto — только с фото (занижает счёт)
      return data?.feedbackCount ?? data?.feedbackCountWithPhoto ?? data?.feedbacks?.length ?? 0;
    } catch {
      return 0;
    }
  }

  async parsePage(url: string, page: number): Promise<ParsedReview[]> {
    const nmId = this.extractNmId(url);
    if (!nmId) return [];

    try {
      const imtId = await this.getImtId(nmId);
      if (!imtId) return [];

      const skip = (page - 1) * 20;
      const apiUrl = `https://feedbacks2.wb.ru/feedbacks/v1/${imtId}?skip=${skip}&take=20`;
      const response = await this.fetchJson<WBFeedbacksResponse>(apiUrl);

      if (!response?.feedbacks?.length) return [];

      return response.feedbacks.map(fb => ({
        author:      fb.wbUserDetails?.name || fb.userName || 'Аноним',
        rating:      fb.productValuation,
        text:        this.cleanText(fb.text || ''),
        date:        fb.createdDate ? this.parseDate(fb.createdDate) : null,
        external_id: String(fb.id)
      }));
    } catch (error) {
      console.error(`WB parse page ${page} error:`, error);
      return [];
    }
  }
}
