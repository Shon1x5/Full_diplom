"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/export.ts
const express_1 = require("express");
const exportController_1 = require("../controllers/exportController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все роуты экспорта требуют авторизации
router.use(auth_1.authMiddleware);
// GET /api/export/json  — скачать отзывы как JSON
router.get('/json', exportController_1.exportController.exportJSON.bind(exportController_1.exportController));
// GET /api/export/csv   — скачать отзывы как CSV
router.get('/csv', exportController_1.exportController.exportCSV.bind(exportController_1.exportController));
exports.default = router;
//# sourceMappingURL=export.js.map