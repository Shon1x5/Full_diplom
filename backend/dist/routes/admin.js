"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/admin.ts
const express_1 = require("express");
const adminController_1 = require("../controllers/adminController");
const auth_1 = require("../middleware/auth");
const adminOnly_1 = require("../middleware/adminOnly");
const router = (0, express_1.Router)();
// Все роуты требуют авторизации + роль admin
router.use(auth_1.authMiddleware, adminOnly_1.adminOnly);
router.get('/stats', adminController_1.adminController.getStats.bind(adminController_1.adminController));
router.get('/users', adminController_1.adminController.getUsers.bind(adminController_1.adminController));
router.delete('/users/:userId', adminController_1.adminController.deleteUser.bind(adminController_1.adminController));
router.get('/tasks', adminController_1.adminController.getAllTasks.bind(adminController_1.adminController));
exports.default = router;
//# sourceMappingURL=admin.js.map