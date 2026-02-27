import { pool } from '../config/database'; // ✅ Добавлен импорт pool
import { redisClient } from '../config/redis'; // ✅ Добавлен импорт redis
import { DictionaryEntry, DictionaryType } from '../types';
import { logger } from '../utils/logger';

const DICTIONARY_CACHE_PREFIX = 'dict:'; // ✅ Добавлено двоеточие для читаемости
const CACHE_TTL = 3600;

export class DictionaryService {
    async getAll(type: DictionaryType): Promise<DictionaryEntry[]> {
        const client = await pool.connect();
        try {
            const result = await client.query(
                'SELECT id, word, type, weight, created_at FROM dictionaries WHERE type = $1 ORDER BY word',
                [type] // ✅ Правильный синтаксис - массив, а не объект
            );
            return result.rows;
        } finally {
            client.release();
        }
    }

    async add(type: DictionaryType, word: string, weight: number = 1.0): Promise<DictionaryEntry> {
        const client = await pool.connect();
        try {
            // Проверка существования
            const existing = await client.query(
                'SELECT id FROM dictionaries WHERE type = $1 AND word = $2',
                [type, word.toLowerCase()] // ✅ Исправлено: word.toLowerCase() а не toLowerCase()
            );

            if (existing.rows.length > 0) {
                throw new Error(`Слово "${word}" уже существует в словаре`);
            }

            // ✅ Добавление нового слова (ОДИН раз, а не два)
            const result = await client.query(
                `INSERT INTO dictionaries (type, word, weight, created_at)
                 VALUES ($1, $2, $3, NOW())
                 RETURNING id, word, type, weight, created_at`,
                [type, word.toLowerCase(), weight]
            );

            // Инвалидация кэша
            await this.invalidateCache(type);

            logger.info(`Added to dictionary ${type}: ${word}`);
            return result.rows[0];

        } catch (error) {
            logger.error('Dictionary add error:', error);
            throw error;
        } finally {
            client.release();
        }
    }

    private async invalidateCache(type: DictionaryType): Promise<void> {
        await redisClient.del(`${DICTIONARY_CACHE_PREFIX}${type}`);
    }
}