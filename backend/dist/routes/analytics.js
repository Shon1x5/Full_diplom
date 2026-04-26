"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/analytics.ts
const express_1 = require("express");
const analyticsController_1 = require("../controllers/analyticsController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все роуты аналитики требуют авторизации
router.use(auth_1.authMiddleware);
// GET /api/analytics/summary — общая сводка
router.get('/summary', analyticsController_1.analyticsController.getSummary.bind(analyticsController_1.analyticsController));
// GET /api/analytics/timeline — временная шкала тональностей
router.get('/timeline', analyticsController_1.analyticsController.getTimeline.bind(analyticsController_1.analyticsController));
// GET /api/analytics/keywords — ключевые слова
router.get('/keywords', analyticsController_1.analyticsController.getKeywords.bind(analyticsController_1.analyticsController));
// GET /api/analytics/distribution — распределение по маркетплейсам
router.get('/distribution', analyticsController_1.analyticsController.getDistribution.bind(analyticsController_1.analyticsController));
// GET /api/analytics/product/:productId — аналитика конкретного продукта
router.get('/product/:productId', analyticsController_1.analyticsController.getProductAnalytics.bind(analyticsController_1.analyticsController));
exports.default = router;
//# sourceMappingURL=analytics.js.map