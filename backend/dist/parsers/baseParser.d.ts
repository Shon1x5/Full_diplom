import { ParsedReview } from '../types';
export interface ProductInfo {
    name: string;
    externalId: string;
}
export declare abstract class BaseParser {
    protected marketplace: string;
    protected axiosInstance: import("axios").AxiosInstance;
    constructor(marketplace: string);
    /**
     * Получение информации о продукте
     */
    abstract getProductInfo(url: string): Promise<ProductInfo>;
    /**
     * Получение общего количества отзывов
     */
    abstract getTotalReviews(url: string): Promise<number>;
    /**
     * Парсинг одной страницы отзывов
     */
    abstract parsePage(url: string, page: number): Promise<ParsedReview[]>;
    /**
     * Повторяет fn до maxAttempts раз при ошибке сети / 5xx
     */
    protected withRetry<T>(fn: () => Promise<T>, maxAttempts?: number, delayMs?: number): Promise<T>;
    /**
     * Загрузка HTML страницы
     */
    protected fetchHtml(url: string): Promise<string>;
    /**
     * Загрузка JSON с API
     */
    protected fetchJson<T>(url: string): Promise<T>;
    /**
     * Парсинг даты из строки
     */
    protected parseDate(dateStr: string): Date | null;
    /**
     * Очистка текста отзыва
     */
    protected cleanText(text: string): string;
}
//# sourceMappingURL=baseParser.d.ts.map