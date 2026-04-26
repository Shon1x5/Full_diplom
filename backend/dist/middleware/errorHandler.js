"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.ApiError = void 0;
const logger_1 = require("../utils/logger");
// Кастомный класс ошибки для API
class ApiError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'ApiError';
    }
}
exports.ApiError = ApiError;
// Мидлвар для обработки ошибок
const errorHandler = (err, req, res, next) => {
    // Логируем ошибку
    logger_1.logger.error(`Ошибка: ${err.message}`);
    logger_1.logger.error(`Stack: ${err.stack}`);
    // Если это наша кастомная ошибка
    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            ...(process.env.NODE_ENV !== 'production' && { errors: err.stack })
        });
    }
    // Если ошибка валидации JWT
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Недействительный токен авторизации'
        });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Токен авторизации истек'
        });
    }
    // Ошибка базы данных (дубликат ключа)
    if (err.message.includes('duplicate key')) {
        return res.status(409).json({
            success: false,
            message: 'Запись с таким ключом уже существует'
        });
    }
    // Непредвиденная ошибка
    return res.status(500).json({
        success: false,
        message: 'Внутренняя ошибка сервера'
    });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map