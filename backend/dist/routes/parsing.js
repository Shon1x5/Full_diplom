"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/parsing.ts
const express_1 = require("express");
const parsingController_1 = require("../controllers/parsingController");
const auth_1 = require("../middleware/auth");
const validator_1 = require("../middleware/validator");
const rateLimit_1 = require("../middleware/rateLimit");
const router = (0, express_1.Router)();
// Все роуты парсинга требуют авторизации
router.use(auth_1.authMiddleware);
// POST /api/parsing/start — запустить парсинг
router.post('/start', rateLimit_1.parsingRateLimit, (0, validator_1.validate)(validator_1.validationSchemas.startParsing), parsingController_1.parsingController.startParsing.bind(parsingController_1.parsingController));
// GET /api/parsing/products — список продуктов пользователя
router.get('/products', parsingController_1.parsingController.getProducts.bind(parsingController_1.parsingController));
// GET /api/parsing/tasks — список задач пользователя
router.get('/tasks', parsingController_1.parsingController.getUserTasks.bind(parsingController_1.parsingController));
// GET /api/parsing/status/:taskId — статус конкретной задачи
router.get('/status/:taskId', parsingController_1.parsingController.getTaskStatus.bind(parsingController_1.parsingController));
// GET /api/parsing/results/:productId — отзывы продукта
router.get('/results/:productId', parsingController_1.parsingController.getResults.bind(parsingController_1.parsingController));
// DELETE /api/parsing/products/:productId — удалить продукт
router.delete('/products/:productId', parsingController_1.parsingController.deleteProduct.bind(parsingController_1.parsingController));
// DELETE /api/parsing/tasks/:taskId — отменить задачу
router.delete('/tasks/:taskId', parsingController_1.parsingController.cancelTask.bind(parsingController_1.parsingController));
exports.default = router;
//# sourceMappingURL=parsing.js.map