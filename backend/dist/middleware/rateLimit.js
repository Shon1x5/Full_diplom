"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsingRateLimit = exports.authRateLimit = exports.createRateLimit = void 0;
const errorHandler_1 = require("./errorHandler");
// ip → store
const store = new Map();
// Очищаем записи каждые 10 минут, чтобы не накапливались
setInterval(() => {
    const now = Date.now();
    for (const [key, val] of store.entries()) {
        if (val.resetAt < now)
            store.delete(key);
    }
}, 10 * 60 * 1000);
/**
 * Создаёт middleware с заданным лимитом запросов за окно времени.
 * @param maxRequests  максимальное кол-во запросов
 * @param windowMs     окно в миллисекундах
 */
const createRateLimit = (maxRequests, windowMs) => {
    return (req, _res, next) => {
        const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
        const key = `${ip}:${req.path}`;
        const now = Date.now();
        let entry = store.get(key);
        if (!entry || entry.resetAt < now) {
            entry = { count: 1, resetAt: now + windowMs };
            store.set(key, entry);
            return next();
        }
        entry.count++;
        if (entry.count > maxRequests) {
            const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
            throw new errorHandler_1.ApiError(429, `Слишком много запросов. Повторите через ${retryAfterSec} секунд.`);
        }
        next();
    };
};
exports.createRateLimit = createRateLimit;
// Готовые лимиты
/** 10 запросов в 15 минут — для auth */
exports.authRateLimit = (0, exports.createRateLimit)(10, 15 * 60 * 1000);
/** 20 запросов в 15 минут — для запуска парсинга */
exports.parsingRateLimit = (0, exports.createRateLimit)(20, 15 * 60 * 1000);
//# sourceMappingURL=rateLimit.js.map