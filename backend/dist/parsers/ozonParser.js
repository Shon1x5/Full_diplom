"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OzonParser = void 0;
const baseParser_1 = require("./baseParser");
class OzonParser extends baseParser_1.BaseParser {
    constructor() {
        super('ozon');
    }
    /**
     * Извлечение ID продукта из URL
     */
    extractProductId(url) {
        const match = url.match(/\/product\/[^/]+-(\d+)\//);
        return match ? match[1] : null;
    }
    /**
     * Получение информации о продукте
     */
    async getProductInfo(url) {
        const productId = this.extractProductId(url);
        if (!productId) {
            throw new Error('Invalid OZON URL');
        }
        try {
            const html = await this.fetchHtml(url);
            const cheerio = require('cheerio');
            const $ = cheerio.load(html);
            // Поиск названия товара
            let productName = $('h1[data-widget="webProductHeading"]').text().trim();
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
        try {
            const html = await this.fetchHtml(url);
            const cheerio = require('cheerio');
            const $ = cheerio.load(html);
            // Поиск элемента с количеством отзывов
            const reviewsText = $('a[href*="reviews"] span').text();
            const match = reviewsText.match(/(\d+)/);
            return match ? parseInt(match[1]) : 0;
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
            // OZON использует API для подгрузки отзывов
            const apiUrl = `https://api.ozon.ru/composer-api.bx/page/json/v2?url=/product/reviews/list&params={"productId":${productId},"page":${page}}`;
            const response = await this.fetchJson(apiUrl);
            // Парсим JSON ответ (структура может меняться)
            const reviews = this.extractReviewsFromOzonResponse(response);
            return reviews.map(review => ({
                author: review.author?.name || 'Аноним',
                rating: review.rating,
                text: this.cleanText(review.text || ''),
                date: review.date ? this.parseDate(review.date) : null
            }));
        }
        catch (error) {
            console.error(`Error parsing page ${page}:`, error);
            return [];
        }
    }
    /**
     * Извлечение отзывов из ответа OZON API
     */
    extractReviewsFromOzonResponse(response) {
        try {
            // Путь к данным может отличаться, пробуем разные варианты
            return response?.reviews ||
                response?.data?.reviews ||
                response?.result?.reviews ||
                [];
        }
        catch {
            return [];
        }
    }
}
exports.OzonParser = OzonParser;
//# sourceMappingURL=ozonParser.js.map