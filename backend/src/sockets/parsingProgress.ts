// src/sockets/parsingProgress.ts
// Хелперы для отправки событий прогресса парсинга через Socket.IO
import { getSocket } from './index';

export interface ProgressPayload {
  taskId: string;
  progress: number;
  parsedReviews: number;
  totalReviews: number;
  message: string;
  timestamp: Date;
}

export interface CompletePayload {
  taskId: string;
  productId: number;
  totalReviews: number;
  message: string;
  timestamp: Date;
}

export interface ErrorPayload {
  taskId: string;
  error: string;
  message: string;
  timestamp: Date;
}

/**
 * Отправить прогресс парсинга подписчикам комнаты задачи
 */
export const emitProgress = (
  taskId: string,
  progress: number,
  parsedReviews: number,
  totalReviews: number,
  message: string = ''
): void => {
  const io = getSocket();
  if (!io) return;

  const payload: ProgressPayload = {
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

/**
 * Отправить событие успешного завершения парсинга
 */
export const emitComplete = (
  taskId: string,
  productId: number,
  totalReviews: number
): void => {
  const io = getSocket();
  if (!io) return;

  const payload: CompletePayload = {
    taskId,
    productId,
    totalReviews,
    message: 'Парсинг успешно завершён',
    timestamp: new Date()
  };

  io.to(`task:${taskId}`).emit('parsing:completed', payload);
  io.emit(`task:${taskId}:completed`, payload);
};

/**
 * Отправить событие ошибки парсинга
 */
export const emitError = (taskId: string, error: string): void => {
  const io = getSocket();
  if (!io) return;

  const payload: ErrorPayload = {
    taskId,
    error,
    message: 'Ошибка при парсинге',
    timestamp: new Date()
  };

  io.to(`task:${taskId}`).emit('parsing:error', payload);
  io.emit(`task:${taskId}:error`, payload);
};

/**
 * Отправить событие отмены задачи
 */
export const emitCancelled = (taskId: string): void => {
  const io = getSocket();
  if (!io) return;

  io.to(`task:${taskId}`).emit('parsing:cancelled', {
    taskId,
    message: 'Задача отменена пользователем',
    timestamp: new Date()
  });
};
