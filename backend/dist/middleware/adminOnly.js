"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminOnly = void 0;
const errorHandler_1 = require("./errorHandler");
const adminOnly = async (req, res, next) => {
    try {
        // Проверяем, что пользователь авторизован (мидлвар auth должен быть вызван до этого)
        if (!req.user) {
            throw new errorHandler_1.ApiError(401, 'Не авторизован');
        }
        // Проверяем роль
        if (req.user.role !== 'admin') {
            throw new errorHandler_1.ApiError(403, 'Доступ запрещен. Требуются права администратора');
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.adminOnly = adminOnly;
//# sourceMappingURL=adminOnly.js.map