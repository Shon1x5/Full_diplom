"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
// src/services/authService.ts
const bcrypt_1 = __importDefault(require("bcrypt"));
const queries_1 = require("../db/queries");
const jwt_1 = require("../config/jwt");
const errorHandler_1 = require("../middleware/errorHandler");
const logger_1 = require("../utils/logger");
const SALT_ROUNDS = 10;
class AuthService {
    /**
     * Регистрация нового пользователя
     */
    async register(userData) {
        // Проверяем — нет ли уже такого email
        const existing = await queries_1.queries.findUserByEmail(userData.email);
        if (existing) {
            throw new errorHandler_1.ApiError(409, 'Пользователь с таким email уже существует');
        }
        // Хешируем пароль
        const password_hash = await bcrypt_1.default.hash(userData.password, SALT_ROUNDS);
        // Создаём пользователя через слой queries
        const newUser = await queries_1.queries.createUser({
            email: userData.email,
            password_hash,
            name: userData.name,
            role: 'user'
        });
        // Генерируем JWT
        const token = (0, jwt_1.generateToken)({
            userId: newUser.id,
            email: newUser.email,
            role: newUser.role
        });
        logger_1.logger.info(`Зарегистрирован пользователь: ${newUser.email}`);
        return { user: newUser, token };
    }
    /**
     * Вход пользователя по email + пароль
     */
    async login(dto) {
        // Ищем пользователя с хешем пароля
        const userWithPassword = await queries_1.queries.findUserByEmailWithPassword(dto.email);
        if (!userWithPassword) {
            throw new errorHandler_1.ApiError(401, 'Неверный email или пароль');
        }
        // Сравниваем пароль
        const passwordValid = await bcrypt_1.default.compare(dto.password, userWithPassword.password_hash);
        if (!passwordValid) {
            throw new errorHandler_1.ApiError(401, 'Неверный email или пароль');
        }
        // Генерируем JWT
        const token = (0, jwt_1.generateToken)({
            userId: userWithPassword.id,
            email: userWithPassword.email,
            role: userWithPassword.role
        });
        // Возвращаем публичные данные (без пароля)
        const { password_hash, ...publicUser } = userWithPassword;
        logger_1.logger.info(`Пользователь вошёл: ${userWithPassword.email}`);
        return { user: publicUser, token };
    }
    /**
     * Получение профиля текущего пользователя
     */
    async getMe(userId) {
        const user = await queries_1.queries.findUserById(userId);
        if (!user) {
            throw new errorHandler_1.ApiError(404, 'Пользователь не найден');
        }
        return user;
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
//# sourceMappingURL=authService.js.map