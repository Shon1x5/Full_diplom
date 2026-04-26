import { Request, Response, NextFunction } from 'express';
export declare class DictionaryController {
    /**
     * GET /api/dictionaries
     * Все словари со статистикой
     */
    getAll(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/dictionaries/:type
     * Слова конкретного словаря
     */
    getByType(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * POST /api/dictionaries
     * Добавить слово. Тело: { type, word, weight? }
     */
    addWord(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * PUT /api/dictionaries/:type/:word
     * Обновить вес слова. Тело: { weight }
     */
    updateWord(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * DELETE /api/dictionaries/:type/:word
     * Удалить слово
     */
    deleteWord(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/dictionaries/stats
     * Статистика по всем словарям
     */
    getStats(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const dictionaryController: DictionaryController;
//# sourceMappingURL=dictionaryController.d.ts.map