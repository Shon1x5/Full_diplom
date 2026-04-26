"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dictionaryController = exports.DictionaryController = void 0;
const dictionaryService_1 = require("../services/dictionaryService");
const queries_1 = require("../db/queries");
const errorHandler_1 = require("../middleware/errorHandler");
const httpResponse_1 = require("../utils/httpResponse");
const dictionaryService = new dictionaryService_1.DictionaryService();
const VALID_TYPES = ['positive', 'negative', 'intensifier', 'negation'];
function validateType(type) {
    if (!VALID_TYPES.includes(type)) {
        throw new errorHandler_1.ApiError(400, `Допустимые типы: ${VALID_TYPES.join(', ')}`);
    }
    return type;
}
class DictionaryController {
    /**
     * GET /api/dictionaries
     * Все словари со статистикой
     */
    async getAll(req, res, next) {
        try {
            if (req.query.type) {
                // Получить слова конкретного типа
                const type = validateType(req.query.type);
                const words = await dictionaryService.getAll(type);
                (0, httpResponse_1.sendSuccess)(res, { type, words, count: words.length });
            }
            else {
                // Все типы сразу
                const [stats, all] = await Promise.all([
                    queries_1.queries.getDictionaryStats(),
                    queries_1.queries.getAllDictionaries()
                ]);
                (0, httpResponse_1.sendSuccess)(res, { stats, dictionaries: all });
            }
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/dictionaries/:type
     * Слова конкретного словаря
     */
    async getByType(req, res, next) {
        try {
            const type = validateType(req.params.type);
            const words = await dictionaryService.getAll(type);
            (0, httpResponse_1.sendSuccess)(res, { type, words, count: words.length });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * POST /api/dictionaries
     * Добавить слово. Тело: { type, word, weight? }
     */
    async addWord(req, res, next) {
        try {
            const { word, weight } = req.body;
            const type = validateType(req.body.type);
            if (!word || typeof word !== 'string' || word.trim().length === 0) {
                throw new errorHandler_1.ApiError(400, 'Поле word обязательно и не может быть пустым');
            }
            const entry = await dictionaryService.add(type, word.trim(), weight ?? 1.0);
            (0, httpResponse_1.sendSuccess)(res, entry, 'Слово добавлено в словарь', 201);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * PUT /api/dictionaries/:type/:word
     * Обновить вес слова. Тело: { weight }
     */
    async updateWord(req, res, next) {
        try {
            const type = validateType(req.params.type);
            const word = decodeURIComponent(req.params.word);
            const weight = parseFloat(req.body.weight);
            if (isNaN(weight) || weight < 0 || weight > 10) {
                throw new errorHandler_1.ApiError(400, 'weight должен быть числом от 0 до 10');
            }
            const updated = await dictionaryService.updateWeight(type, word, weight);
            if (!updated)
                throw new errorHandler_1.ApiError(404, 'Слово не найдено');
            (0, httpResponse_1.sendSuccess)(res, { type, word, weight }, 'Вес слова обновлён');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /api/dictionaries/:type/:word
     * Удалить слово
     */
    async deleteWord(req, res, next) {
        try {
            const type = validateType(req.params.type);
            const word = decodeURIComponent(req.params.word);
            const deleted = await dictionaryService.delete(type, word);
            if (!deleted)
                throw new errorHandler_1.ApiError(404, 'Слово не найдено');
            (0, httpResponse_1.sendSuccess)(res, { type, word }, 'Слово удалено из словаря');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/dictionaries/stats
     * Статистика по всем словарям
     */
    async getStats(req, res, next) {
        try {
            const stats = await queries_1.queries.getDictionaryStats();
            (0, httpResponse_1.sendSuccess)(res, stats);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.DictionaryController = DictionaryController;
exports.dictionaryController = new DictionaryController();
//# sourceMappingURL=dictionaryController.js.map