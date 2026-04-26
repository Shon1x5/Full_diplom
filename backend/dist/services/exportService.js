"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportService = exports.ExportService = void 0;
// src/services/exportService.ts
const database_1 = require("../config/database");
const logger_1 = require("../utils/logger");
class ExportService {
    /**
     * Получение данных для экспорта
     */
    async fetchReviews(options) {
        let query = `
      SELECT
        r.id,
        p.name        AS product_name,
        p.marketplace,
        p.url         AS product_url,
        r.author,
        r.rating,
        r.text,
        r.pros,
        r.cons,
        r.date,
        r.sentiment_label,
        r.sentiment_score,
        r.created_at
      FROM reviews r
      JOIN products p ON r.product_id = p.id
      WHERE 1 = 1
    `;
        const params = [];
        let idx = 1;
        if (options.productId) {
            query += ` AND r.product_id = $${idx++}`;
            params.push(options.productId);
        }
        if (options.userId) {
            query += ` AND p.user_id = $${idx++}`;
            params.push(options.userId);
        }
        if (options.marketplace) {
            query += ` AND r.marketplace = $${idx++}`;
            params.push(options.marketplace);
        }
        if (options.sentiment) {
            query += ` AND r.sentiment_label = $${idx++}`;
            params.push(options.sentiment);
        }
        if (options.startDate) {
            query += ` AND r.date >= $${idx++}`;
            params.push(options.startDate);
        }
        if (options.endDate) {
            query += ` AND r.date <= $${idx++}`;
            params.push(options.endDate);
        }
        query += ' ORDER BY r.date DESC';
        if (options.limit) {
            query += ` LIMIT $${idx++}`;
            params.push(options.limit);
        }
        const { rows } = await database_1.pool.query(query, params);
        return rows;
    }
    /**
     * Экспорт в JSON
     */
    async exportJSON(options) {
        try {
            const rows = await this.fetchReviews(options);
            const data = {
                exportedAt: new Date().toISOString(),
                total: rows.length,
                filters: {
                    productId: options.productId,
                    marketplace: options.marketplace,
                    sentiment: options.sentiment,
                    startDate: options.startDate,
                    endDate: options.endDate
                },
                reviews: rows.map(r => ({
                    id: r.id,
                    productName: r.product_name,
                    marketplace: r.marketplace,
                    productUrl: r.product_url,
                    author: r.author,
                    rating: r.rating,
                    text: r.text,
                    pros: r.pros,
                    cons: r.cons,
                    date: r.date,
                    sentimentLabel: r.sentiment_label,
                    sentimentScore: r.sentiment_score,
                    createdAt: r.created_at
                }))
            };
            logger_1.logger.info(`Экспорт JSON: ${rows.length} отзывов`);
            return JSON.stringify(data, null, 2);
        }
        catch (error) {
            logger_1.logger.error('ExportService.exportJSON error:', error);
            throw error;
        }
    }
    /**
     * Экспорт в CSV
     */
    async exportCSV(options) {
        try {
            const rows = await this.fetchReviews(options);
            const headers = [
                'ID',
                'Продукт',
                'Маркетплейс',
                'URL продукта',
                'Автор',
                'Рейтинг',
                'Текст отзыва',
                'Плюсы',
                'Минусы',
                'Дата',
                'Тональность',
                'Оценка тональности',
                'Дата добавления'
            ];
            const escape = (val) => {
                if (val === null || val === undefined)
                    return '';
                const str = String(val).replace(/"/g, '""');
                // Оборачиваем в кавычки если есть запятые, кавычки или переносы
                if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                    return `"${str}"`;
                }
                return str;
            };
            const lines = [headers.join(',')];
            for (const r of rows) {
                lines.push([
                    escape(r.id),
                    escape(r.product_name),
                    escape(r.marketplace),
                    escape(r.product_url),
                    escape(r.author),
                    escape(r.rating),
                    escape(r.text),
                    escape(r.pros),
                    escape(r.cons),
                    escape(r.date ? new Date(r.date).toISOString().split('T')[0] : ''),
                    escape(r.sentiment_label),
                    escape(r.sentiment_score),
                    escape(r.created_at ? new Date(r.created_at).toISOString() : '')
                ].join(','));
            }
            logger_1.logger.info(`Экспорт CSV: ${rows.length} отзывов`);
            // BOM для корректного открытия в Excel
            return '\uFEFF' + lines.join('\n');
        }
        catch (error) {
            logger_1.logger.error('ExportService.exportCSV error:', error);
            throw error;
        }
    }
}
exports.ExportService = ExportService;
exports.exportService = new ExportService();
//# sourceMappingURL=exportService.js.map