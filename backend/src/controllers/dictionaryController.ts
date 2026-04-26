// src/controllers/dictionaryController.ts
import { Request, Response, NextFunction } from 'express';
import { DictionaryService } from '../services/dictionaryService';
import { queries } from '../db/queries';
import { ApiError } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/httpResponse';
import { DictionaryType } from '../types';

const dictionaryService = new DictionaryService();

const VALID_TYPES: DictionaryType[] = ['positive', 'negative', 'intensifier', 'negation'];

function validateType(type: string): DictionaryType {
  if (!VALID_TYPES.includes(type as DictionaryType)) {
    throw new ApiError(400, `Допустимые типы: ${VALID_TYPES.join(', ')}`);
  }
  return type as DictionaryType;
}

export class DictionaryController {
  /**
   * GET /api/dictionaries
   * Все словари со статистикой
   */
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.query.type) {
        // Получить слова конкретного типа
        const type = validateType(req.query.type as string);
        const words = await dictionaryService.getAll(type);
        sendSuccess(res, { type, words, count: words.length });
      } else {
        // Все типы сразу
        const [stats, all] = await Promise.all([
          queries.getDictionaryStats(),
          queries.getAllDictionaries()
        ]);
        sendSuccess(res, { stats, dictionaries: all });
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/dictionaries/:type
   * Слова конкретного словаря
   */
  async getByType(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = validateType(req.params.type);
      const words = await dictionaryService.getAll(type);
      sendSuccess(res, { type, words, count: words.length });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/dictionaries
   * Добавить слово. Тело: { type, word, weight? }
   */
  async addWord(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { word, weight } = req.body;
      const type = validateType(req.body.type);

      if (!word || typeof word !== 'string' || word.trim().length === 0) {
        throw new ApiError(400, 'Поле word обязательно и не может быть пустым');
      }

      const entry = await dictionaryService.add(type, word.trim(), weight ?? 1.0);
      sendSuccess(res, entry, 'Слово добавлено в словарь', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/dictionaries/:type/:word
   * Обновить вес слова. Тело: { weight }
   */
  async updateWord(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type   = validateType(req.params.type);
      const word   = decodeURIComponent(req.params.word);
      const weight = parseFloat(req.body.weight);

      if (isNaN(weight) || weight < 0 || weight > 10) {
        throw new ApiError(400, 'weight должен быть числом от 0 до 10');
      }

      const updated = await dictionaryService.updateWeight(type, word, weight);
      if (!updated) throw new ApiError(404, 'Слово не найдено');

      sendSuccess(res, { type, word, weight }, 'Вес слова обновлён');
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/dictionaries/:type/:word
   * Удалить слово
   */
  async deleteWord(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = validateType(req.params.type);
      const word = decodeURIComponent(req.params.word);

      const deleted = await dictionaryService.delete(type, word);
      if (!deleted) throw new ApiError(404, 'Слово не найдено');

      sendSuccess(res, { type, word }, 'Слово удалено из словаря');
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/dictionaries/stats
   * Статистика по всем словарям
   */
  async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await queries.getDictionaryStats();
      sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}

export const dictionaryController = new DictionaryController();
