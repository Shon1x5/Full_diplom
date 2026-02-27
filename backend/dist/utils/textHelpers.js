"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDate = exports.extractProductName = exports.extractProductId = exports.tokenize = exports.cleanText = void 0;
const cleanText = (text) => {
    return text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
};
exports.cleanText = cleanText;
const tokenize = (text) => {
    return (0, exports.cleanText)(text).split(' ').filter(word => word.length > 0);
};
exports.tokenize = tokenize;
const extractProductId = (url, marketplace) => {
    switch (marketplace) {
        case 'wildberries':
            const wbMatch = url.match(/\/catalog\/(\d+)\/detail\.aspx/);
            return wbMatch ? wbMatch[1] : null;
        case 'ozon':
            const ozonMatch = url.match(/\/product\/[^/]+-(\d+)\//);
            return ozonMatch ? ozonMatch[1] : null;
        case 'yandex':
            const yandexMatch = url.match(/\/product--[^/]+\/(\d+)/);
            return yandexMatch ? yandexMatch[1] : null;
        default:
            return null;
    }
};
exports.extractProductId = extractProductId;
const extractProductName = (html, marketplace) => {
    const cheerio = require('cheerio');
    const $ = cheerio.load(html);
    switch (marketplace) {
        case 'wildberries':
            return $('h1[data-link="text{:selectedNomenclature}"]').text().trim() || null;
        case 'ozon':
            return $('h1[data-widget="webProductHeading"]').text().trim() || null;
        case 'yandex':
            return $('h1[data-additional-zone="title"]').text().trim() || null;
        default:
            return null;
    }
};
exports.extractProductName = extractProductName;
const formatDate = (dateStr) => {
    try {
        const date = new Date(dateStr);
        return isNaN(date.getTime()) ? null : date;
    }
    catch {
        return null;
    }
};
exports.formatDate = formatDate;
//# sourceMappingURL=textHelpers.js.map