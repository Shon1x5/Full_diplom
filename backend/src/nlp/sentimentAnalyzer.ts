import { Tokenizer } from './tokenizer';
import { redisClient, redisAvailable } from '../config/redis';
import { pool } from '../config/database';
import { SentimentResult } from '../types';

export class SentimentAnalyzer {
  private static readonly POSITIVE_KEY = 'dict:positive';
  private static readonly NEGATIVE_KEY = 'dict:negative';
  private static readonly INTENSIFIERS_KEY = 'dict:intensifiers';
  private static readonly NEGATIONS_KEY = 'dict:negations';

  private static readonly NEUTRAL_THRESHOLD = 0.1;

  static async analyze(text: string): Promise<SentimentResult> {
    const words = Tokenizer.extractWords(text);

    let score = 0;
    let negationMultiplier = 1;
    let intensifierMultiplier = 1;

    const positiveWords: string[] = [];
    const negativeWords: string[] = [];
    const intensifiers: string[] = [];
    const negations: string[] = [];

    for (let i = 0; i < words.length; i++) {
      const word = words[i];

      if (await this.isNegation(word)) {
        negationMultiplier *= -1;
        negations.push(word);
        continue;
      }

      if (await this.isIntensifier(word)) {
        const intensifierValue = await this.getIntensifierValue(word);
        intensifierMultiplier *= intensifierValue;
        intensifiers.push(word);
        continue;
      }

      const positiveScore = await this.getPositiveScore(word);
      if (positiveScore !== 0) {
        score += positiveScore * intensifierMultiplier * negationMultiplier;
        positiveWords.push(word);
        intensifierMultiplier = 1;
        negationMultiplier = 1;
        continue;
      }

      const negativeScore = await this.getNegativeScore(word);
      if (negativeScore !== 0) {
        score += negativeScore * intensifierMultiplier * negationMultiplier;
        negativeWords.push(word);
        intensifierMultiplier = 1;
        negationMultiplier = 1;
        continue;
      }

      negationMultiplier = 1;
      intensifierMultiplier = 1;
    }

    score = Math.max(-1, Math.min(1, score / 5));

    let label: 'positive' | 'negative' | 'neutral';
    let confidence: number;

    if (Math.abs(score) < SentimentAnalyzer.NEUTRAL_THRESHOLD) {
      label = 'neutral';
      confidence = 1 - Math.abs(score);
    } else {
      label = score > 0 ? 'positive' : 'negative';
      confidence = Math.abs(score);
    }

    return {
      score,
      label,
      sentiment: label,
      confidence,
      details: { positiveWords, negativeWords, intensifiers, negations }
    };
  }

  // ─── Redis или PostgreSQL ──────────────────────────────────────────────────

  private static async lookup(redisKey: string, dbType: string, word: string): Promise<string | null> {
    if (redisAvailable) {
      try {
        const val = await redisClient.hGet(redisKey, word);
        return val ?? null;
      } catch {
        // Redis упал в процессе — падаем в БД
      }
    }
    // Fallback: PostgreSQL
    try {
      const res = await pool.query(
        'SELECT weight FROM dictionaries WHERE type = $1 AND word = $2 LIMIT 1',
        [dbType, word]
      );
      return res.rows.length > 0 ? String(res.rows[0].weight) : null;
    } catch {
      return null;
    }
  }

  private static async isNegation(word: string): Promise<boolean> {
    const val = await this.lookup(this.NEGATIONS_KEY, 'negation', word);
    return val !== null;
  }

  private static async isIntensifier(word: string): Promise<boolean> {
    const val = await this.lookup(this.INTENSIFIERS_KEY, 'intensifier', word);
    return val !== null;
  }

  private static async getIntensifierValue(word: string): Promise<number> {
    const val = await this.lookup(this.INTENSIFIERS_KEY, 'intensifier', word);
    return val ? parseFloat(val) : 1;
  }

  private static async getPositiveScore(word: string): Promise<number> {
    const val = await this.lookup(this.POSITIVE_KEY, 'positive', word);
    return val ? parseFloat(val) : 0;
  }

  private static async getNegativeScore(word: string): Promise<number> {
    const val = await this.lookup(this.NEGATIVE_KEY, 'negative', word);
    return val ? parseFloat(val) : 0;
  }
}
