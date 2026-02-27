import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';

let io: SocketServer | null = null;

/**
 * Инициализация Socket.IO сервера
 */
export const initSocket = (server: HttpServer): SocketServer => {
  io = new SocketServer(server, {
    cors: {
      origin: '*', // В продакшене заменить на конкретный домен
      methods: ['GET', 'POST']
    }
  });

  console.log('✅ Socket.IO initialized');

  io.on('connection', (socket) => {
    console.log('🔌 New client connected:', socket.id);

    // Подписка на обновления задачи
    socket.on('subscribe:task', (data: { taskId: number }) => {
      const room = `task:${data.taskId}`;
      socket.join(room);
      console.log(`📡 Client ${socket.id} subscribed to ${room}`);
    });

    // Отписка от задачи
    socket.on('unsubscribe:task', (data: { taskId: number }) => {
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

/**
 * Получение экземпляра Socket.IO (для использования в сервисах)
 */
export const getSocket = (): SocketServer | null => {
  return io;
};

/**
 * Отправка события конкретному пользователю/задаче
 */
export const emitToTask = (taskId: number, event: string, data: any) => {
  if (io) {
    io.to(`task:${taskId}`).emit(event, data);
  }
};

/**
 * Отправка события всем подключенным клиентам
 */
export const emitToAll = (event: string, data: any) => {
  if (io) {
    io.emit(event, data);
  }
};

/**
 * Отправка прогресса парсинга
 */
export const emitParsingProgress = (
  taskId: number,
  progress: number,
  parsedReviews: number,
  totalReviews: number
) => {
  emitToTask(taskId, 'parsing:progress', {
    taskId,
    progress,
    parsedReviews,
    totalReviews,
    message: `Обработано ${parsedReviews} из ${totalReviews} отзывов`
  });
};

/**
 * Отправка завершения парсинга
 */
export const emitParsingComplete = (
  taskId: number,
  productId: number,
  totalReviews: number
) => {
  emitToTask(taskId, 'parsing:completed', {
    taskId,
    productId,
    totalReviews,
    message: 'Парсинг успешно завершен'
  });
};

/**
 * Отправка ошибки парсинга
 */
export const emitParsingError = (
  taskId: number,
  error: string
) => {
  emitToTask(taskId, 'parsing:error', {
    taskId,
    error,
    message: 'Ошибка при парсинге'
  });
};

// Экспортируем io для использования в других файлах
export { io };