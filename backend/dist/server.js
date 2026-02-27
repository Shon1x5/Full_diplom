"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app")); // ✅ импортируем app из app.ts
const http_1 = __importDefault(require("http"));
const sockets_1 = require("./sockets");
const server = http_1.default.createServer(app_1.default);
const PORT = process.env.PORT || 3000;
// Инициализация Socket.IO
(0, sockets_1.initSocket)(server);
// Базовый маршрут для проверки
app_1.default.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
//# sourceMappingURL=server.js.map