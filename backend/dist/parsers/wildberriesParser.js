"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WildberriesParser = void 0;
const baseParser_1 = require("./baseParser");
class WildberriesParser extends baseParser_1.BaseParser {
    constructor() {
        super('wildberries');
    }
    /**
     * Извлечение ID продукта из URL
     */
    extractProductId(url) {
        const match = url.match(/\/catalog\/(\d+)\/detail\.aspx/);
        return match ? match[1] : null;
    }
    /**
     * Получение информации о продукте
     */
    async getProductInfo(url) {
        const productId = this.extractProductId(url);
        if (!productId) {
            throw new Error('Invalid Wildberries URL');
        }
        try {
            // Загружаем страницу товара для получения названия
            const html = await this.fetchHtml(url);
            // Парсим название через cheerio
            const cheerio = require('cheerio');
            const $ = cheerio.load(html);
            // Пробуем разные селекторы для названия
            let productName = $('h1[data-link="text{:selectedNomenclature}"]').text().trim();
            if (!productName) {
                productName = $('h1').first().text().trim();
            }
            return {
                name: productName || 'Неизвестный товар',
                externalId: productId
            };
        }
        catch (error) {
            console.error('Error fetching product info:', error);
            return {
                name: 'Неизвестный товар',
                externalId: productId
            };
        }
    }
    /**
     * Получение общего количества отзывов
     */
    async getTotalReviews(url) {
        const productId = this.extractProductId(url);
        if (!productId)
            return 0;
        try {
            // Используем API Wildberries для получения количества отзывов
            const apiUrl = `https://feedbacks-api.wildberries.ru/api/v1/feedbacks?productId=${productId}&take=1&skip=0`;
            const data = await this.fetchJson(apiUrl);
            return data?.data?.count || 0;
        }
        catch (error) {
            console.error('Error getting total reviews:', error);
            return 0;
        }
    }
    /**
     * Парсинг одной страницы отзывов
     */
    async parsePage(url, page) {
        const productId = this.extractProductId(url);
        if (!productId)
            return [];
        try {
            // Wildberries использует API с пагинацией
            const skip = (page - 1) * 20; // 20 отзывов на странице
            const apiUrl = `https://feedbacks-api.wildberries.ru/api/v1/feedbacks?productId=${productId}&take=20&skip=${skip}`;
            const response = await this.fetchJson(apiUrl);
            if (!response?.data?.feedbacks) {
                return [];
            }
            return response.data.feedbacks.map(feedback => ({
                author: feedback.user?.name || 'Аноним',
                rating: feedback.productValuation,
                text: this.cleanText(feedback.text || ''),
                date: feedback.createdDate ? this.parseDate(feedback.createdDate) : null
            }));
        }
        catch (error) {
            console.error(`Error parsing page ${page}:`, error);
            return [];
        }
    }
}
exports.WildberriesParser = WildberriesParser;
//# sourceMappingURL=wildberriesParser.js.map