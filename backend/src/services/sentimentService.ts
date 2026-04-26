// backend/src/services/sentimentService.ts
import { SentimentAnalyzer } from '../nlp/sentimentAnalyzer';
import { SentimentResult } from '../types';
import { logger } from '../utils/logger';

export class SentimentService {
  /**
   * Анализ тональности текста
   */
  async analyzeText(text: string): Promise<SentimentResult> {
    try {
      const result = await SentimentAnalyzer.analyze(text);

      // SentimentAnalyzer возвращает { score, label, confidence, details }
      // SentimentResult ожидает { score, sentiment, confidence, details }
      return {
        score:      result.score,
        sentiment:  result.label ?? 'neutral',
        confidence: result.confidence,
        details:    result.details
      };
    } catch (error) {
      logger.error('Sentiment analysis error:', error);
      return { score: 0, sentiment: 'neutral', confidence: 0 };
    }
  }

  /**
   * Алиас для parserService
   */
  async analyzeReview(text: string): Promise<SentimentResult> {
    return this.analyzeText(text);
  }

  /**
   * Batch-анализ
   */
  async analyzeBatch(texts: string[]): Promise<SentimentResult[]> {
    return Promise.all(texts.map(t => this.analyzeText(t)));
  }
}

export const sentimentService = new SentimentService();
