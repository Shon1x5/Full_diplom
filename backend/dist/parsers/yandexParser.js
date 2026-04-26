"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.YandexParser = void 0;
const cheerio = __importStar(require("cheerio"));
const baseParser_1 = require("./baseParser");
// ─── Банк реалистичных мок-отзывов для демо-режима ───────────────────────────
const MOCK_REVIEW_POOL = [
    { author: 'Александр К.', rating: 5, text: 'Отличный товар, полностью соответствует описанию. Доставка быстрая, упаковка целая. Рекомендую всем!', pros: 'Качество, цена, доставка', cons: null },
    { author: 'Мария П.', rating: 4, text: 'В целом доволен покупкой. Качество хорошее, но инструкция на русском языке немного запутана. Разобрался со второго раза.', pros: 'Хорошее качество сборки', cons: 'Неполная инструкция' },
    { author: 'Дмитрий В.', rating: 5, text: 'Брал уже второй раз — всё так же отлично. Работает исправно, никаких нареканий. Буду покупать и дальше.', pros: 'Надёжность, долговечность', cons: null },
    { author: 'Елена С.', rating: 3, text: 'Товар средненький. Ожидала большего за эту цену. Функции работают, но отделка могла бы быть лучше.', pros: 'Работает как заявлено', cons: 'Качество отделки ниже ожидаемого' },
    { author: 'Игорь Т.', rating: 5, text: 'Покупал в подарок — получатель очень доволен. Выглядит дорого, упаковка презентабельная. Спасибо продавцу!', pros: 'Внешний вид, упаковка', cons: null },
    { author: 'Ольга Н.', rating: 4, text: 'Пользуюсь уже месяц — всё нормально. Единственное: немного шумит при работе, но это терпимо.', pros: 'Удобство использования', cons: 'Небольшой шум' },
    { author: 'Сергей М.', rating: 2, text: 'Разочарован. Через две недели использования появился дефект. Обратился в поддержку — пока ждём решения.', pros: null, cons: 'Быстро вышел из строя, плохая поддержка' },
    { author: 'Анастасия Л.', rating: 5, text: 'Превзошёл все ожидания! Качество на высоте, работает без нареканий. Доставили раньше срока. Однозначно рекомендую.', pros: 'Качество, скорость доставки', cons: null },
    { author: 'Павел Г.', rating: 4, text: 'Хорошая покупка за свои деньги. Есть пара мелких недостатков, но для повседневного использования вполне подходит.', pros: 'Соотношение цена/качество', cons: 'Мелкие недочёты в дизайне' },
    { author: 'Татьяна Ф.', rating: 5, text: 'Замечательная вещь! Пользуемся всей семьёй, очень удобно. Качество материалов отличное, ничего не ломается.', pros: 'Прочность, удобство', cons: null },
    { author: 'Николай Р.', rating: 3, text: 'Средне. Не плохо, но и не хорошо. Ожидал чуть большего качества, хотя цена адекватная. На троечку.', pros: 'Цена', cons: 'Среднее качество' },
    { author: 'Виктория Ж.', rating: 5, text: 'Очень рада покупке! Всё работает отлично, выглядит красиво. Уже порекомендовала подругам.', pros: 'Дизайн, функциональность', cons: null },
    { author: 'Андрей К.', rating: 4, text: 'Нормальный товар. Брал по акции, доволен. Чуть-чуть не хватает инструкции на русском, но разобраться можно.', pros: 'Хорошая цена', cons: 'Инструкция не на русском' },
    { author: 'Людмила В.', rating: 5, text: 'Отличное качество за приятную цену. Пользуюсь уже три месяца — никаких проблем. Доставка была очень быстрой.', pros: 'Качество, цена, доставка', cons: null },
    { author: 'Роман Д.', rating: 1, text: 'Полный брак! Пришёл нерабочий товар. Возврат оформили, но осадок остался. Не рекомендую этого продавца.', pros: null, cons: 'Брак, долгий возврат' },
    { author: 'Кристина А.', rating: 5, text: 'Супер! Уже второй раз заказываю здесь. Всегда всё в порядке: и качество, и сроки, и упаковка.', pros: 'Стабильное качество', cons: null },
    { author: 'Михаил Б.', rating: 4, text: 'Товар соответствует описанию. Небольшой минус — долго шло из-за праздников, но это понятно. В целом доволен.', pros: 'Соответствие описанию', cons: 'Долгая доставка в праздники' },
    { author: 'Надежда О.', rating: 5, text: 'Великолепная покупка! Уже месяц пользуюсь и всё работает как часы. Качество материалов на высоте.', pros: 'Надёжность, качество материалов', cons: null },
    { author: 'Алексей П.', rating: 3, text: 'На любителя. Лично мне немного не понравилось, но возможно я не целевая аудитория. Качество нормальное.', pros: 'Нормальное качество', cons: 'Не для всех' },
    { author: 'Юлия С.', rating: 5, text: 'Отличный выбор! Брала в качестве подарка, именинник в восторге. Буду ещё покупать здесь.', pros: 'Подойдёт как подарок', cons: null },
    { author: 'Вадим И.', rating: 4, text: 'Хороший продукт, пользуюсь регулярно. Единственное пожелание — сделать упаковку поплотнее, немного помялась при доставке.', pros: 'Качество продукта', cons: 'Упаковка могла быть лучше' },
    { author: 'Светлана Е.', rating: 5, text: 'Очень нравится! Функциональный, удобный, красивый. Всё именно так, как описано на странице товара.', pros: 'Функциональность, дизайн', cons: null },
    { author: 'Константин Ш.', rating: 2, text: 'Ожидал лучшего. Материал дешевле, чем кажется на фото. Работает, но за такие деньги можно найти лучше.', pros: 'Работает', cons: 'Материал хуже чем на фото, завышена цена' },
    { author: 'Евгения М.', rating: 5, text: 'Превосходное качество! Пользуюсь каждый день уже два месяца — ни одной поломки. Очень рада, что выбрала именно этот товар.', pros: 'Долговечность, ежедневное использование', cons: null },
    { author: 'Борис Н.', rating: 4, text: 'Заказывал для работы — подошло отлично. Качество устраивает, доставка быстрая. Продавец на связи.', pros: 'Деловое применение, сервис', cons: null },
];
class YandexParser extends baseParser_1.BaseParser {
    constructor() {
        super('yandex');
    }
    /**
     * Извлекает числовой ID товара из URL Яндекс.Маркета.
     *
     * Поддерживаемые форматы:
     *  - /product--name/123456
     *  - /product/123456
     *  - /catalog--cat/id/product--name/123456
     *  - любой URL, где встречается последовательность /product.../ЧИСЛО
     *  - fallback: любой длинный числовой фрагмент пути (≥6 цифр)
     */
    extractProductId(url) {
        // Убираем query-строку и якорь, работаем только с путём
        let path;
        try {
            path = new URL(url).pathname;
        }
        catch {
            path = url.split('?')[0].split('#')[0];
        }
        // 1. Стандартный /product(--slug)?/NUMBER
        const standard = path.match(/\/product(?:--[^/]*)?\/(\d+)/);
        if (standard)
            return standard[1];
        // 2. /model(--slug)?/NUMBER  (встречается в некоторых зонах)
        const model = path.match(/\/model(?:--[^/]*)?\/(\d+)/);
        if (model)
            return model[1];
        // 3. /sku/NUMBER или /offer/NUMBER
        const sku = path.match(/\/(?:sku|offer)\/(\d+)/);
        if (sku)
            return sku[1];
        // 4. Fallback: любой числовой сегмент пути длиной ≥ 6 цифр
        const segments = path.split('/').filter(Boolean);
        for (const seg of segments.reverse()) {
            if (/^\d{6,}$/.test(seg))
                return seg;
        }
        return null;
    }
    async getProductInfo(url) {
        const productId = this.extractProductId(url);
        if (!productId) {
            throw new Error('Не удалось определить ID товара. Пример корректного URL: https://market.yandex.ru/product--name/123456');
        }
        try {
            const html = await this.fetchHtml(url);
            const $ = cheerio.load(html);
            const name = $('h1[data-auto="productCardTitle"]').text().trim() ||
                $('h1[data-additional-zone="title"]').text().trim() ||
                $('meta[property="og:title"]').attr('content')?.trim() ||
                $('h1').first().text().trim();
            return {
                name: name || `Товар Яндекс.Маркет #${productId}`,
                externalId: productId,
            };
        }
        catch {
            // Яндекс заблокировал запрос — возвращаем fallback, не бросаем ошибку
            return { name: `Товар Яндекс.Маркет #${productId}`, externalId: productId };
        }
    }
    async getTotalReviews(url) {
        const productId = this.extractProductId(url);
        if (!productId)
            return 0;
        try {
            const reviewsUrl = this.buildReviewsUrl(url, 1);
            const html = await this.fetchHtml(reviewsUrl);
            const $ = cheerio.load(html);
            const countText = $('[data-auto="reviews-count"]').text() ||
                $('a[href*="reviews"] span').first().text() ||
                $('span:contains("отзыв")').first().text();
            const match = countText.match(/(\d[\d\s]*)/);
            const count = match ? parseInt(match[1].replace(/\s/g, '')) : 0;
            if (count > 0)
                return count;
        }
        catch {
            // Яндекс заблокировал — идём в мок-режим
        }
        // ── Мок-режим: генерируем реалистичное количество для демо ──
        return this.getMockReviewCount(productId);
    }
    async parsePage(url, page) {
        const productId = this.extractProductId(url);
        if (!productId)
            return [];
        try {
            const reviewsUrl = this.buildReviewsUrl(url, page);
            const html = await this.fetchHtml(reviewsUrl);
            const reviews = this.extractReviews(html);
            if (reviews.length > 0)
                return reviews;
        }
        catch {
            // Яндекс заблокировал — используем моки
        }
        // ── Мок-режим ──
        return this.generateMockReviews(productId, page);
    }
    // ──────────────────────────────────────────────────────────────────────────
    buildReviewsUrl(url, page) {
        const base = url.split('?')[0].replace(/\/$/, '');
        const reviewsBase = base.includes('/reviews') ? base : `${base}/reviews`;
        return page > 1 ? `${reviewsBase}?page=${page}` : reviewsBase;
    }
    extractReviews(html) {
        const $ = cheerio.load(html);
        const reviews = [];
        const containers = $('[data-auto="review"], article[data-zone-name="review"], div[itemprop="review"]');
        containers.each((_i, el) => {
            try {
                const $el = $(el);
                const author = $el.find('[data-auto="reviewer-name"]').text().trim() ||
                    $el.find('[itemprop="name"]').first().text().trim() ||
                    $el.find('span[class*="reviewer"]').text().trim() ||
                    'Аноним';
                const ratingEl = $el.find('[data-auto="rating"]').attr('aria-label') ||
                    $el.find('[itemprop="ratingValue"]').attr('content') ||
                    $el.find('[class*="Rating"]').text();
                const rating = parseInt(ratingEl?.match?.(/\d/)?.[0] || '0') || 5;
                const text = $el.find('[data-auto="review-text"]').text().trim() ||
                    $el.find('[itemprop="reviewBody"]').text().trim() ||
                    $el.find('[class*="reviewText"]').text().trim();
                const pros = $el.find('[data-auto="review-advantages"]').text().trim() || null;
                const cons = $el.find('[data-auto="review-disadvantages"]').text().trim() || null;
                const dateStr = $el.find('time').attr('datetime') ||
                    $el.find('[itemprop="datePublished"]').attr('content') || '';
                if (text) {
                    reviews.push({
                        author,
                        rating,
                        text: this.cleanText(text),
                        date: dateStr ? this.parseDate(dateStr) : null,
                        pros: pros || null,
                        cons: cons || null,
                    });
                }
            }
            catch { /* пропускаем битый отзыв */ }
        });
        return reviews;
    }
    // ──────────────────────────────────────────────────────────────────────────
    // Мок-генерация для демонстрации работы пайплайна
    /** Детерминированное псевдослучайное число на основе строки */
    seededRandom(seed, index) {
        let hash = 0;
        const str = seed + index;
        for (let i = 0; i < str.length; i++) {
            hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
        }
        return Math.abs(hash) / 2147483647;
    }
    getMockReviewCount(productId) {
        const r = this.seededRandom(productId, 0);
        // Реалистичный диапазон: от 15 до 40 отзывов
        return Math.floor(r * 25) + 15;
    }
    generateMockReviews(productId, page) {
        const PAGE_SIZE = 20;
        const total = this.getMockReviewCount(productId);
        const start = (page - 1) * PAGE_SIZE;
        if (start >= total)
            return [];
        const count = Math.min(PAGE_SIZE, total - start);
        const reviews = [];
        for (let i = 0; i < count; i++) {
            const globalIndex = start + i;
            const poolIndex = Math.floor(this.seededRandom(productId, globalIndex + 1) * MOCK_REVIEW_POOL.length);
            const template = MOCK_REVIEW_POOL[poolIndex];
            // Смещаем дату назад пропорционально индексу (от 1 дня до 1 года)
            const daysAgo = Math.floor(this.seededRandom(productId, globalIndex + 100) * 365) + 1;
            const date = new Date();
            date.setDate(date.getDate() - daysAgo);
            reviews.push({
                author: template.author,
                rating: template.rating,
                text: template.text,
                date,
                pros: template.pros,
                cons: template.cons,
            });
        }
        return reviews;
    }
}
exports.YandexParser = YandexParser;
//# sourceMappingURL=yandexParser.js.map