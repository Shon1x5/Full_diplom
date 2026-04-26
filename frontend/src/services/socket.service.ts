// src/services/socket.service.ts
import { io, Socket } from 'socket.io-client';

// В продакшне (Docker) REACT_APP_WS_URL пустая → используем текущий origin (nginx proxy /socket.io/)
// В dev REACT_APP_WS_URL=http://localhost:3000 → прямое подключение к бэкенду
const WS_URL = process.env.REACT_APP_WS_URL ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');

let socket: Socket | null = null;

const socketService = {
  connect(): Socket {
    if (socket?.connected) return socket;

    socket = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 5
    });

    socket.on('connect', () => console.log('🔌 Socket connected:', socket?.id));
    socket.on('disconnect', () => console.log('🔌 Socket disconnected'));
    socket.on('connect_error', (err) => console.error('Socket error:', err.message));

    return socket;
  },

  disconnect(): void {
    socket?.disconnect();
    socket = null;
  },

  subscribeToTask(
    taskId: string,
    onProgress: (data: any) => void,
    onComplete: (data: any) => void,
    onError: (data: any) => void
  ): void {
    if (!socket) this.connect();

    // Снимаем предыдущие листенеры для этой задачи во избежание дублей
    this.unsubscribeFromTask(taskId);

    const progressHandler = (d: any) => { if (d.taskId === taskId) onProgress(d); };
    const completedHandler = (d: any) => { if (d.taskId === taskId) onComplete(d); };
    const errorHandler = (d: any) => { if (d.taskId === taskId) onError(d); };

    socket!.emit('subscribe:task', { taskId });
    socket!.on('parsing:progress',  progressHandler);
    socket!.on('parsing:completed', completedHandler);
    socket!.on('parsing:error',     errorHandler);
    socket!.on(`task:${taskId}:progress`,  onProgress);
    socket!.on(`task:${taskId}:completed`, onComplete);
    socket!.on(`task:${taskId}:error`,     onError);
  },

  unsubscribeFromTask(taskId: string): void {
    if (!socket) return;
    socket.emit('unsubscribe:task', { taskId });
    // task-specific channels
    socket.off(`task:${taskId}:progress`);
    socket.off(`task:${taskId}:completed`);
    socket.off(`task:${taskId}:error`);
    // глобальные каналы тоже нужно очистить, иначе накапливаются
    socket.off('parsing:progress');
    socket.off('parsing:completed');
    socket.off('parsing:error');
  },

  isConnected(): boolean {
    return socket?.connected ?? false;
  }
};

export default socketService;
