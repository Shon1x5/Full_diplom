"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/demo.ts
const express_1 = require("express");
const demoController_1 = require("../controllers/demoController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authMiddleware);
// POST /api/demo/seed — загрузить 50 демо-отзывов
router.post('/seed', demoController_1.demoController.seed.bind(demoController_1.demoController));
// POST /api/demo/import-csv — импорт из CSV
router.post('/import-csv', demoController_1.demoController.importCsv.bind(demoController_1.demoController));
exports.default = router;
//# sourceMappingURL=demo.js.map