"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitCancelled = exports.emitError = exports.emitComplete = exports.emitProgress = void 0;
// src/sockets/parsingProgress.ts
// Хелперы для отправки событий прогресса парсинга через Socket.IO
const index_1 = require("./index");
/**
 * Отправить прогресс парсинга подписчикам комнаты задачи
 */
const emitProgress = (taskId, progress, parsedReviews, totalReviews, message = '') => {
    const io = (0, index_1.getSocket)();
    if (!io)
        return;
    const payload = {
        taskId,
        progress,
        parsedReviews,
        totalReviews,
        message,
        timestamp: new Date()
    };
    // Отправляем в комнату задачи и всем (для общего дашборда)
    io.to(`task:${taskId}`).emit('parsing:progress', payload);
    io.emit(`task:${taskId}:progress`, payload);
};
exports.emitProgress = emitProgress;
/**
 * Отправить событие успешного завершения парсинга
 */
const emitComplete = (taskId, productId, totalReviews) => {
    const io = (0, index_1.getSocket)();
    if (!io)
        return;
    const payload = {
        taskId,
        productId,
        totalReviews,
        message: 'Парсинг успешно завершён',
        timestamp: new Date()
    };
    io.to(`task:${taskId}`).emit('parsing:completed', payload);
    io.emit(`task:${taskId}:completed`, payload);
};
exports.emitComplete = emitComplete;
/**
 * Отправить событие ошибки парсинга
 */
const emitError = (taskId, error) => {
    const io = (0, index_1.getSocket)();
    if (!io)
        return;
    const payload = {
        taskId,
        error,
        message: 'Ошибка при парсинге',
        timestamp: new Date()
    };
    io.to(`task:${taskId}`).emit('parsing:error', payload);
    io.emit(`task:${taskId}:error`, payload);
};
exports.emitError = emitError;
/**
 * Отправить событие отмены задачи
 */
const emitCancelled = (taskId) => {
    const io = (0, index_1.getSocket)();
    if (!io)
        return;
    io.to(`task:${taskId}`).emit('parsing:cancelled', {
        taskId,
        message: 'Задача отменена пользователем',
        timestamp: new Date()
    });
};
exports.emitCancelled = emitCancelled;
//# sourceMappingURL=parsingProgress.js.map