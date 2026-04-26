// src/services/analyticsService.ts
import { pool } from '../config/database';
import { queries } from '../db/queries';
import { ApiError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export interface SentimentDistribution {
  positive: number;
  negative: number;
  neutral: number;
  total: number;
  positivePercent: number;
  negativePercent: number;
  neutralPercent: number;
}

export interface TimelinePoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
  total: number;
}

export interface KeywordEntry {
  word: string;
  count: number;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface SummaryData {
  totalReviews: number;
  totalProducts: number;
  averageRating: number;
  distribution: SentimentDistribution;
  topProducts: Array<{
    id: number;
    name: string;
    marketplace: string;
    reviewCount: number;
    averageRating: number;
    positivePct: number;
  }>;
}

export class AnalyticsService {
  /**
   * Общая сводка: счётчики, распределение, топ продуктов
   */
  async getSummary(userId?: number): Promise<SummaryData> {
    try {
      const stats = await queries.getOverallStats(userId);

      // Средний рейтинг
      let ratingQuery = `SELECT COALESCE(AVG(r.rating), 0) AS avg_rating
                         FROM reviews r
                         JOIN products p ON r.product_id = p.id`;
      const ratingParams: any[] = [];
      if (userId) {
        ratingQuery += ' WHERE p.user_id = $1';
        ratingParams.push(userId);
      }
      const { rows: ratingRows } = await pool.query(ratingQuery, ratingParams);
      const averageRating = parseFloat(ratingRows[0].avg_rating) || 0;

      // Топ-5 продуктов по количеству отзывов
      let topQuery = `
        SELECT
          p.id,
          p.name,
          p.marketplace,
          COUNT(r.id)::int                                               AS review_count,
          COALESCE(AVG(r.rating), 0)                                    AS average_rating,
          ROUND(
            100.0 * COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END)
            / NULLIF(COUNT(r.id), 0), 1
          )                                                              AS positive_pct
        FROM products p
        LEFT JOIN reviews r ON p.id = r.product_id
      `;
      const topParams: any[] = [];
      if (userId) {
        topQuery += ' WHERE p.user_id = $1';
        topParams.push(userId);
      }
      topQuery += ' GROUP BY p.id, p.name, p.marketplace ORDER BY review_count DESC LIMIT 5';

      const { rows: topRows } = await pool.query(topQuery, topParams);

      const total = stats.totalReviews;
      const distribution: SentimentDistribution = {
        positive: stats.positive,
        negative: stats.negative,
        neutral: stats.neutral,
        total,
        positivePercent: total > 0 ? Math.round((stats.positive / total) * 100) : 0,
        negativePercent: total > 0 ? Math.round((stats.negative / total) * 100) : 0,
        neutralPercent:  total > 0 ? Math.round((stats.neutral  / total) * 100) : 0
      };

      return {
        totalReviews: stats.totalReviews,
        totalProducts: stats.totalProducts,
        averageRating: Math.round(averageRating * 10) / 10,
        distribution,
        topProducts: topRows.map(r => ({
          id: r.id,
          name: r.name,
          marketplace: r.marketplace,
          reviewCount: r.review_count,
          averageRating: Math.round(parseFloat(r.average_rating) * 10) / 10,
          positivePct: parseFloat(r.positive_pct) || 0
        }))
      };
    } catch (error) {
      logger.error('AnalyticsService.getSummary error:', error);
      throw error;
    }
  }

  /**
   * Временна́я шкала тональностей по дням
   */
  async getTimeline(
    productId?: number,
    days: number = 30,
    userId?: number
  ): Promise<TimelinePoint[]> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      let query = `
        SELECT
          DATE(r.date)                                                    AS day,
          COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END)::int AS positive,
          COUNT(CASE WHEN r.sentiment_label = 'negative' THEN 1 END)::int AS negative,
          COUNT(CASE WHEN r.sentiment_label = 'neutral'  THEN 1 END)::int AS neutral,
          COUNT(r.id)::int                                                AS total
        FROM reviews r
        JOIN products p ON r.product_id = p.id
        WHERE r.date >= $1
      `;
      const params: any[] = [startDate];
      let idx = 2;

      if (productId) {
        query += ` AND r.product_id = $${idx++}`;
        params.push(productId);
      }
      if (userId) {
        query += ` AND p.user_id = $${idx++}`;
        params.push(userId);
      }

      query += ' GROUP BY DATE(r.date) ORDER BY day ASC';

      const { rows } = await pool.query(query, params);

      return rows.map(row => ({
        date: row.day instanceof Date
          ? row.day.toISOString().split('T')[0]
          : String(row.day),
        positive: row.positive,
        negative: row.negative,
        neutral:  row.neutral,
        total:    row.total
      }));
    } catch (error) {
      logger.error('AnalyticsService.getTimeline error:', error);
      throw error;
    }
  }

  /**
   * Топ ключевых слов из отзывов
   */
  async getKeywords(
    productId?: number,
    limit: number = 20,
    userId?: number
  ): Promise<{ positive: KeywordEntry[]; negative: KeywordEntry[] }> {
    try {
      let query = `
        SELECT r.text, r.sentiment_label
        FROM reviews r
        JOIN products p ON r.product_id = p.id
        WHERE r.text IS NOT NULL
      `;
      const params: any[] = [];
      let idx = 1;

      if (productId) {
        query += ` AND r.product_id = $${idx++}`;
        params.push(productId);
      }
      if (userId) {
        query += ` AND p.user_id = $${idx++}`;
        params.push(userId);
      }
      query += ' LIMIT 1000';

      const { rows } = await pool.query(query, params);

      // Частотный анализ (стоп-слова)
      const stopWords = new Set([
        'и', 'в', 'на', 'с', 'по', 'к', 'за', 'из', 'от', 'до',
        'для', 'что', 'как', 'это', 'но', 'а', 'не', 'же', 'бы',
        'при', 'он', 'она', 'они', 'мы', 'вы', 'я', 'их', 'его',
        'все', 'так', 'уже', 'был', 'или', 'да', 'нет', 'очень',
        'есть', 'то', 'ещё', 'ее', 'мне', 'тоже', 'если', 'тут'
      ]);

      const freq: Record<string, Record<string, number>> = { positive: {}, negative: {} };

      for (const row of rows) {
        const label: string = row.sentiment_label;
        if (label !== 'positive' && label !== 'negative') continue;

        const words = (row.text as string)
          .toLowerCase()
          .replace(/[^а-яёa-z\s]/gi, ' ')
          .split(/\s+/)
          .filter(w => w.length > 3 && !stopWords.has(w));

        for (const word of words) {
          freq[label][word] = (freq[label][word] || 0) + 1;
        }
      }

      const toSorted = (map: Record<string, number>, sentiment: 'positive' | 'negative'): KeywordEntry[] =>
        Object.entries(map)
          .sort((a, b) => b[1] - a[1])
          .slice(0, limit)
          .map(([word, count]) => ({ word, count, sentiment }));

      return {
        positive: toSorted(freq.positive, 'positive'),
        negative: toSorted(freq.negative, 'negative')
      };
    } catch (error) {
      logger.error('AnalyticsService.getKeywords error:', error);
      throw error;
    }
  }

  /**
   * Распределение тональностей по маркетплейсам
   */
  async getDistribution(userId?: number): Promise<Array<{
    marketplace: string;
    positive: number;
    negative: number;
    neutral: number;
    total: number;
  }>> {
    try {
      let query = `
        SELECT
          r.marketplace,
          COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END)::int AS positive,
          COUNT(CASE WHEN r.sentiment_label = 'negative' THEN 1 END)::int AS negative,
          COUNT(CASE WHEN r.sentiment_label = 'neutral'  THEN 1 END)::int AS neutral,
          COUNT(r.id)::int                                                 AS total
        FROM reviews r
        JOIN products p ON r.product_id = p.id
      `;
      const params: any[] = [];
      if (userId) {
        query += ' WHERE p.user_id = $1';
        params.push(userId);
      }
      query += ' GROUP BY r.marketplace ORDER BY total DESC';

      const { rows } = await pool.query(query, params);
      return rows;
    } catch (error) {
      logger.error('AnalyticsService.getDistribution error:', error);
      throw error;
    }
  }

  /**
   * Полная аналитика конкретного продукта
   */
  async getProductAnalytics(productId: number): Promise<{
    product: any;
    distribution: SentimentDistribution;
    timeline: TimelinePoint[];
    keywords: { positive: KeywordEntry[]; negative: KeywordEntry[] };
    averageRating: number;
  }> {
    try {
      const { rows: productRows } = await pool.query(
        'SELECT * FROM products WHERE id = $1',
        [productId]
      );
      if (!productRows[0]) {
        throw new ApiError(404, 'Продукт не найден');
      }

      const [timeline, keywords, statsRes] = await Promise.all([
        this.getTimeline(productId, 30),
        this.getKeywords(productId),
        pool.query(
          `SELECT
             COALESCE(AVG(rating), 0)                                    AS avg_rating,
             COUNT(*)::int                                               AS total,
             COUNT(CASE WHEN sentiment_label = 'positive' THEN 1 END)::int AS positive,
             COUNT(CASE WHEN sentiment_label = 'negative' THEN 1 END)::int AS negative,
             COUNT(CASE WHEN sentiment_label = 'neutral'  THEN 1 END)::int AS neutral
           FROM reviews WHERE product_id = $1`,
          [productId]
        )
      ]);

      const s = statsRes.rows[0];
      const total = s.total;

      const distribution: SentimentDistribution = {
        positive: s.positive,
        negative: s.negative,
        neutral:  s.neutral,
        total,
        positivePercent: total > 0 ? Math.round((s.positive / total) * 100) : 0,
        negativePercent: total > 0 ? Math.round((s.negative / total) * 100) : 0,
        neutralPercent:  total > 0 ? Math.round((s.neutral  / total) * 100) : 0
      };

      return {
        product: productRows[0],
        distribution,
        timeline,
        keywords,
        averageRating: Math.round(parseFloat(s.avg_rating) * 10) / 10
      };
    } catch (error) {
      logger.error('AnalyticsService.getProductAnalytics error:', error);
      throw error;
    }
  }
}

export const analyticsService = new AnalyticsService();
