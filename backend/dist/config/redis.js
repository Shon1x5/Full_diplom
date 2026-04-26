"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setRedisKey = exports.getRedisKey = exports.connectRedis = exports.redisClient = exports.redisAvailable = void 0;
const redis_1 = require("redis");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const redisUrl = `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;
exports.redisAvailable = false;
exports.redisClient = (0, redis_1.createClient)({
    url: redisUrl,
    password: process.env.REDIS_PASSWORD || undefined,
    socket: {
        reconnectStrategy: false // отключаем автоматический реконнект
    }
});
exports.redisClient.on('error', () => {
    // Подавляем ошибки — Redis опционален
});
const connectRedis = async () => {
    try {
        await exports.redisClient.connect();
        exports.redisAvailable = true;
        console.log('✅ Redis connected');
    }
    catch {
        console.warn('⚠️  Redis unavailable, continuing without it');
    }
};
exports.connectRedis = connectRedis;
const getRedisKey = async (key) => {
    if (!exports.redisAvailable)
        return null;
    return await exports.redisClient.get(key);
};
exports.getRedisKey = getRedisKey;
const setRedisKey = async (key, value, ttl) => {
    if (!exports.redisAvailable)
        return;
    if (ttl) {
        await exports.redisClient.setEx(key, ttl, value);
    }
    else {
        await exports.redisClient.set(key, value);
    }
};
exports.setRedisKey = setRedisKey;
//# sourceMappingURL=redis.js.map