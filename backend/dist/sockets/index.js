"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = exports.emitParsingError = exports.emitParsingComplete = exports.emitParsingProgress = exports.emitToAll = exports.emitToTask = exports.getSocket = exports.initSocket = void 0;
const socket_io_1 = require("socket.io");
let io = null;
exports.io = io;
/**
 * Инициализация Socket.IO сервера
 */
const initSocket = (server) => {
    exports.io = io = new socket_io_1.Server(server, {
        cors: {
            origin: '*', // В продакшене заменить на конкретный домен
            methods: ['GET', 'POST']
        }
    });
    console.log('✅ Socket.IO initialized');
    io.on('connection', (socket) => {
        console.log('🔌 New client connected:', socket.id);
        // Подписка на обновления задачи
        socket.on('subscribe:task', (data) => {
            const room = `task:${data.taskId}`;
            socket.join(room);
            console.log(`📡 Client ${socket.id} subscribed to ${room}`);
        });
        // Отписка от задачи
        socket.on('unsubscribe:task', (data) => {
            const room = `task:${data.taskId}`;
            socket.leave(room);
            console.log(`📡 Client ${socket.id} unsubscribed from ${room}`);
        });
        socket.on('disconnect', () => {
            console.log('🔌 Client disconnected:', socket.id);
        });
    });
    return io;
};
exports.initSocket = initSocket;
/**
 * Получение экземпляра Socket.IO (для использования в сервисах)
 */
const getSocket = () => {
    return io;
};
exports.getSocket = getSocket;
/**
 * Отправка события конкретному пользователю/задаче
 */
const emitToTask = (taskId, event, data) => {
    if (io) {
        io.to(`task:${taskId}`).emit(event, data);
    }
};
exports.emitToTask = emitToTask;
/**
 * Отправка события всем подключенным клиентам
 */
const emitToAll = (event, data) => {
    if (io) {
        io.emit(event, data);
    }
};
exports.emitToAll = emitToAll;
/**
 * Отправка прогресса парсинга
 */
const emitParsingProgress = (taskId, progress, parsedReviews, totalReviews) => {
    (0, exports.emitToTask)(taskId, 'parsing:progress', {
        taskId,
        progress,
        parsedReviews,
        totalReviews,
        message: `Обработано ${parsedReviews} из ${totalReviews} отзывов`
    });
};
exports.emitParsingProgress = emitParsingProgress;
/**
 * Отправка завершения парсинга
 */
const emitParsingComplete = (taskId, productId, totalReviews) => {
    (0, exports.emitToTask)(taskId, 'parsing:completed', {
        taskId,
        productId,
        totalReviews,
        message: 'Парсинг успешно завершен'
    });
};
exports.emitParsingComplete = emitParsingComplete;
/**
 * Отправка ошибки парсинга
 */
const emitParsingError = (taskId, error) => {
    (0, exports.emitToTask)(taskId, 'parsing:error', {
        taskId,
        error,
        message: 'Ошибка при парсинге'
    });
};
exports.emitParsingError = emitParsingError;
//# sourceMappingURL=index.js.map