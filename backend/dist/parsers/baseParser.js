"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseParser = void 0;
const axios_1 = __importDefault(require("axios"));
class BaseParser {
    constructor(marketplace) {
        this.axiosInstance = axios_1.default.create({
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        this.marketplace = marketplace;
    }
    /**
     * Загрузка HTML страницы
     */
    async fetchHtml(url) {
        const response = await this.axiosInstance.get(url);
        return response.data;
    }
    /**
     * Загрузка JSON с API
     */
    async fetchJson(url) {
        const response = await this.axiosInstance.get(url);
        return response.data;
    }
    /**
     * Парсинг даты из строки
     */
    parseDate(dateStr) {
        try {
            const date = new Date(dateStr);
            return isNaN(date.getTime()) ? null : date;
        }
        catch {
            return null;
        }
    }
    /**
     * Очистка текста отзыва
     */
    cleanText(text) {
        return text
            .replace(/\s+/g, ' ')
            .replace(/[^\p{L}\p{N}\s.!?,]/gu, '')
            .trim();
    }
}
exports.BaseParser = BaseParser;
//# sourceMappingURL=baseParser.js.map