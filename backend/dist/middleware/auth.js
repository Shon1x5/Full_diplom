"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const errorHandler_1 = require("./errorHandler");
const jwt_1 = require("../config/jwt");
const logger_1 = require("../utils/logger");
const authMiddleware = async (req, res, next) => {
    try {
        // Получаем токен из заголовка Authorization
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new errorHandler_1.ApiError(401, 'Токен авторизации не предоставлен');
        }
        const token = authHeader.split(' ')[1];
        if (!token) {
            throw new errorHandler_1.ApiError(401, 'Токен авторизации не предоставлен');
        }
        // Верифицируем токен
        const decoded = (0, jwt_1.verifyToken)(token);
        if (!decoded) {
            throw new errorHandler_1.ApiError(401, 'Недействительный токен авторизации');
        }
        // Добавляем информацию о пользователе в запрос
        req.user = {
            id: decoded.userId,
            email: decoded.email,
            role: decoded.role
        };
        logger_1.logger.debug(`Пользователь авторизован: ${decoded.email} (${decoded.role})`);
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.authMiddleware = authMiddleware;
//# sourceMappingURL=auth.js.map