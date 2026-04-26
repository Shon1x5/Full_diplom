"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/dictionary.ts
const express_1 = require("express");
const dictionaryController_1 = require("../controllers/dictionaryController");
const auth_1 = require("../middleware/auth");
const adminOnly_1 = require("../middleware/adminOnly");
const router = (0, express_1.Router)();
// GET /api/dictionaries — просмотр доступен всем авторизованным
router.get('/', auth_1.authMiddleware, dictionaryController_1.dictionaryController.getAll.bind(dictionaryController_1.dictionaryController));
router.get('/stats', auth_1.authMiddleware, dictionaryController_1.dictionaryController.getStats.bind(dictionaryController_1.dictionaryController));
router.get('/:type', auth_1.authMiddleware, dictionaryController_1.dictionaryController.getByType.bind(dictionaryController_1.dictionaryController));
// Изменение словарей — только admin
router.post('/', auth_1.authMiddleware, adminOnly_1.adminOnly, dictionaryController_1.dictionaryController.addWord.bind(dictionaryController_1.dictionaryController));
router.put('/:type/:word', auth_1.authMiddleware, adminOnly_1.adminOnly, dictionaryController_1.dictionaryController.updateWord.bind(dictionaryController_1.dictionaryController));
router.delete('/:type/:word', auth_1.authMiddleware, adminOnly_1.adminOnly, dictionaryController_1.dictionaryController.deleteWord.bind(dictionaryController_1.dictionaryController));
exports.default = router;
//# sourceMappingURL=dictionary.js.map