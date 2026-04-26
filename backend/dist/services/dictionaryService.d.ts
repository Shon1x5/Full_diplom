import { DictionaryEntry, DictionaryType } from '../types';
export declare class DictionaryService {
    getAll(type: DictionaryType): Promise<DictionaryEntry[]>;
    add(type: DictionaryType, word: string, weight?: number): Promise<DictionaryEntry>;
    delete(type: DictionaryType, word: string): Promise<boolean>;
    updateWeight(type: DictionaryType, word: string, weight: number): Promise<boolean>;
    /**
     * Загружает все типы словарей из PostgreSQL в Redis.
     * Вызывается при старте сервера.
     */
    loadToRedis(): Promise<void>;
    /**
     * Перезагружает один тип словаря в Redis.
     */
    reloadTypeInRedis(type: DictionaryType): Promise<void>;
}
//# sourceMappingURL=dictionaryService.d.ts.map