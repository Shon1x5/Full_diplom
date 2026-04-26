"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/index.ts — агрегатор всех маршрутов API
const express_1 = require("express");
const auth_1 = __importDefault(require("./auth"));
const parsing_1 = __importDefault(require("./parsing"));
const analytics_1 = __importDefault(require("./analytics"));
const dictionary_1 = __importDefault(require("./dictionary"));
const export_1 = __importDefault(require("./export"));
const admin_1 = __importDefault(require("./admin"));
const demo_1 = __importDefault(require("./demo"));
const router = (0, express_1.Router)();
router.use('/auth', auth_1.default);
router.use('/parsing', parsing_1.default);
router.use('/analytics', analytics_1.default);
router.use('/dictionaries', dictionary_1.default);
router.use('/export', export_1.default);
router.use('/admin', admin_1.default);
router.use('/demo', demo_1.default);
// Healthcheck для API-роутера
router.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
exports.default = router;
//# sourceMappingURL=index.js.map