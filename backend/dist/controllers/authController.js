"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = exports.AuthController = void 0;
const authService_1 = require("../services/authService");
const httpResponse_1 = require("../utils/httpResponse");
class AuthController {
    /**
     * POST /api/auth/register
     * Тело: { email, password, name? }
     */
    async register(req, res, next) {
        try {
            const { email, password, name } = req.body;
            const result = await authService_1.authService.register({ email, password, name });
            (0, httpResponse_1.sendSuccess)(res, result, 'Регистрация прошла успешно', 201);
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * POST /api/auth/login
     * Тело: { email, password }
     */
    async login(req, res, next) {
        try {
            const { email, password } = req.body;
            const result = await authService_1.authService.login({ email, password });
            (0, httpResponse_1.sendSuccess)(res, result, 'Вход выполнен успешно');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /api/auth/me
     * Требует Bearer-токен
     */
    async getMe(req, res, next) {
        try {
            const userId = req.user.id;
            const user = await authService_1.authService.getMe(userId);
            (0, httpResponse_1.sendSuccess)(res, user);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AuthController = AuthController;
exports.authController = new AuthController();
//# sourceMappingURL=authController.js.map