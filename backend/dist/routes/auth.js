"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/auth.ts
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const auth_1 = require("../middleware/auth");
const validator_1 = require("../middleware/validator");
const rateLimit_1 = require("../middleware/rateLimit");
const router = (0, express_1.Router)();
// POST /api/auth/register
router.post('/register', rateLimit_1.authRateLimit, (0, validator_1.validate)(validator_1.validationSchemas.register), authController_1.authController.register.bind(authController_1.authController));
// POST /api/auth/login
router.post('/login', rateLimit_1.authRateLimit, (0, validator_1.validate)(validator_1.validationSchemas.login), authController_1.authController.login.bind(authController_1.authController));
// GET /api/auth/me  (требует авторизации)
router.get('/me', auth_1.authMiddleware, authController_1.authController.getMe.bind(authController_1.authController));
exports.default = router;
//# sourceMappingURL=auth.js.map