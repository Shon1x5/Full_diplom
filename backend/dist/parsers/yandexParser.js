"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YandexParser = void 0;
const baseParser_1 = require("./baseParser");
class YandexParser extends baseParser_1.BaseParser {
    constructor() {
        super('yandex');
    }
    /**
     * Извлечение ID продукта из URL
     */
    extractProductId(url) {
        const match = url.match(/\/product--[^/]+\/(\d+)/);
        return match ? match[1] : null;
    }
    /**
     * Получение информации о продукте
     */
    async getProductInfo(url) {
        const productId = this.extractProductId(url);
        if (!productId) {
            throw new Error('Invalid Yandex.Market URL');
        }
        try {
            const html = await this.fetchHtml(url);
            const cheerio = require('cheerio');
            const $ = cheerio.load(html);
            // Поиск названия товара
            let productName = $('h1[data-additional-zone="title"]').text().trim();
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
            const reviewsText = $('a[href*="reviews"] span:contains("отзыв")').text();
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
            // Формируем URL страницы с отзывами
            const reviewsUrl = url.includes('/reviews')
                ? `${url}&page=${page}`
                : `${url}/reviews?page=${page}`;
            const html = await this.fetchHtml(reviewsUrl);
            const reviews = this.extractReviewsFromHtml(html);
            return reviews;
        }
        catch (error) {
            console.error(`Error parsing page ${page}:`, error);
            return [];
        }
    }
    /**
     * Извлечение отзывов из HTML Яндекс.Маркета
     */
    extractReviewsFromHtml(html) {
        const cheerio = require('cheerio');
        const $ = cheerio.load(html);
        const reviews = [];
        // Поиск блоков с отзывами
        $('article[data-zone-name="review"]').each((i, element) => {
            try {
                const $review = $(element);
                // Извлечение автора
                const author = $review.find('meta[itemprop="name"]').attr('content') ||
                    $review.find('span[itemprop="name"]').text() ||
                    'Аноним';
                // Извлечение рейтинга
                const ratingStr = $review.find('meta[itemprop="ratingValue"]').attr('content') ||
                    $review.find('span[aria-hidden="true"]').first().text();
                const rating = parseInt(ratingStr) || 0;
                // Извлечение текста
                const text = $review.find('span[itemprop="reviewBody"]').text() ||
                    $review.find('div[data-zone-name="reviewBody"]').text() ||
                    '';
                // Извлечение даты
                const dateStr = $review.find('meta[itemprop="datePublished"]').attr('content') ||
                    $review.find('time').attr('datetime') ||
                    '';
                if (text.trim()) {
                    reviews.push({
                        author: author.trim(),
                        rating: rating > 0 ? rating : 5,
                        text: this.cleanText(text),
                        date: dateStr ? this.parseDate(dateStr) : null
                    });
                }
            }
            catch (error) {
                console.error('Error parsing review element:', error);
            }
        });
        return reviews;
    }
}
exports.YandexParser = YandexParser;
//# sourceMappingURL=yandexParser.js.map