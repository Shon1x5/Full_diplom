import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
declare let io: SocketServer | null;
/**
 * Инициализация Socket.IO сервера
 */
export declare const initSocket: (server: HttpServer) => SocketServer;
/**
 * Получение экземпляра Socket.IO (для использования в сервисах)
 */
export declare const getSocket: () => SocketServer | null;
/**
 * Отправка события конкретному пользователю/задаче
 */
export declare const emitToTask: (taskId: number, event: string, data: any) => void;
/**
 * Отправка события всем подключенным клиентам
 */
export declare const emitToAll: (event: string, data: any) => void;
/**
 * Отправка прогресса парсинга
 */
export declare const emitParsingProgress: (taskId: number, progress: number, parsedReviews: number, totalReviews: number) => void;
/**
 * Отправка завершения парсинга
 */
export declare const emitParsingComplete: (taskId: number, productId: number, totalReviews: number) => void;
/**
 * Отправка ошибки парсинга
 */
export declare const emitParsingError: (taskId: number, error: string) => void;
export { io };
//# sourceMappingURL=index.d.ts.map