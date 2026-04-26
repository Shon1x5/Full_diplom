"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportController = exports.ExportController = void 0;
const exportService_1 = require("../services/exportService");
const errorHandler_1 = require("../middleware/errorHandler");
const logger_1 = require("../utils/logger");
class ExportController {
    /**
     * Разбираем общие query-параметры экспорта
     */
    parseOptions(req) {
        const options = {};
        if (req.user.role !== 'admin') {
            options.userId = req.user.id;
        }
        else if (req.query.userId) {
            options.userId = parseInt(req.query.userId, 10);
        }
        if (req.query.productId) {
            options.productId = parseInt(req.query.productId, 10);
        }
        if (req.query.marketplace) {
            options.marketplace = req.query.marketplace;
        }
        if (req.query.sentiment) {
            const s = req.query.sentiment;
            if (!['positive', 'negative', 'neutral'].includes(s)) {
                throw new errorHandler_1.ApiError(400, 'sentiment: positive | negative | neutral');
            }
            options.sentiment = s;
        }
        if (req.query.startDate) {
            options.startDate = new Date(req.query.startDate);
        }
        if (req.query.endDate) {
            options.endDate = new Date(req.query.endDate);
        }
        if (req.query.limit) {
            options.limit = parseInt(req.query.limit, 10);
        }
        return options;
    }
    /**
     * GET /api/export/json
     */
    async exportJSON(req, res, next) {
        try {
            const options = this.parseOptions(req);
            const json = await exportService_1.exportService.exportJSON(options);
            const filename = `reviews_${Date.now()}.json`;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(json);
            logger_1.logger.info(`Exported JSON: ${filename}`);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/export/csv
     */
    async exportCSV(req, res, next) {
        try {
            const options = this.parseOptions(req);
            const csv = await exportService_1.exportService.exportCSV(options);
            const filename = `reviews_${Date.now()}.csv`;
            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(csv);
            logger_1.logger.info(`Exported CSV: ${filename}`);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ExportController = ExportController;
exports.exportController = new ExportController();
//# sourceMappingURL=exportController.js.map