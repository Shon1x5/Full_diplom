import { pool } from '../config/database';
import { redisClient, redisAvailable } from '../config/redis';
import { DictionaryEntry, DictionaryType } from '../types';
import { ApiError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

// Маппинг типов словаря → ключи Redis (используются SentimentAnalyzer-ом)
const TYPE_TO_REDIS_KEY: Record<DictionaryType, string> = {
  positive:    'dict:positive',
  negative:    'dict:negative',
  intensifier: 'dict:intensifiers',
  negation:    'dict:negations'
};

export class DictionaryService {
  async getAll(type: DictionaryType): Promise<DictionaryEntry[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'SELECT id, word, type, weight, created_at FROM dictionaries WHERE type = $1 ORDER BY word',
        [type]
      );
      return result.rows;
    } finally {
      client.release();
    }
  }

  async add(type: DictionaryType, word: string, weight: number = 1.0): Promise<DictionaryEntry> {
    const client = await pool.connect();
    try {
      const existing = await client.query(
        'SELECT id FROM dictionaries WHERE type = $1 AND word = $2',
        [type, word.toLowerCase()]
      );

      if (existing.rows.length > 0) {
        throw new ApiError(409, `Слово "${word}" уже существует в словаре`);
      }

      const result = await client.query(
        `INSERT INTO dictionaries (type, word, weight, created_at)
         VALUES ($1, $2, $3, NOW())
         RETURNING id, word, type, weight, created_at`,
        [type, word.toLowerCase(), weight]
      );

      // Перезагружаем словарь в Redis после изменения
      await this.reloadTypeInRedis(type);

      logger.info(`Added to dictionary ${type}: ${word}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Dictionary add error:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(type: DictionaryType, word: string): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM dictionaries WHERE type = $1 AND word = $2',
      [type, word.toLowerCase()]
    );
    if ((rowCount ?? 0) > 0) {
      await this.reloadTypeInRedis(type);
    }
    return (rowCount ?? 0) > 0;
  }

  async updateWeight(type: DictionaryType, word: string, weight: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      'UPDATE dictionaries SET weight = $3, updated_at = NOW() WHERE type = $1 AND word = $2',
      [type, word.toLowerCase(), weight]
    );
    if ((rowCount ?? 0) > 0) {
      await this.reloadTypeInRedis(type);
    }
    return (rowCount ?? 0) > 0;
  }

  /**
   * Загружает все типы словарей из PostgreSQL в Redis.
   * Вызывается при старте сервера.
   */
  async loadToRedis(): Promise<void> {
    if (!redisAvailable) {
      console.warn('⚠️  Redis unavailable — dictionaries loaded from DB on each request');
      return;
    }
    for (const type of Object.keys(TYPE_TO_REDIS_KEY) as DictionaryType[]) {
      await this.reloadTypeInRedis(type);
    }
    console.log('✅ Dictionaries loaded to Redis');
  }

  /**
   * Перезагружает один тип словаря в Redis.
   */
  async reloadTypeInRedis(type: DictionaryType): Promise<void> {
    if (!redisAvailable) return;
    const key = TYPE_TO_REDIS_KEY[type];
    const words = await this.getAll(type);

    await redisClient.del(key);

    if (words.length > 0) {
      const mapping: Record<string, string> = {};
      for (const w of words) {
        mapping[w.word] = String(w.weight);
      }
      await redisClient.hSet(key, mapping);
    }
  }
}
