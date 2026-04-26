"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const http_1 = __importDefault(require("http"));
const sockets_1 = require("./sockets");
const redis_1 = require("./config/redis");
const dictionaryService_1 = require("./services/dictionaryService");
const server = http_1.default.createServer(app_1.default);
const PORT = process.env.PORT || 3000;
// Инициализация Socket.IO
(0, sockets_1.initSocket)(server);
// Базовый маршрут для проверки
app_1.default.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
const start = async () => {
    // Подключаем Redis
    await (0, redis_1.connectRedis)();
    // Загружаем словари из БД в Redis (нужно для анализа тональности)
    const dictService = new dictionaryService_1.DictionaryService();
    await dictService.loadToRedis();
    server.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
    });
};
start().catch(err => {
    console.error('❌ Startup error:', err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map