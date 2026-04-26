// src/hooks/useSocket.ts
import { useEffect } from 'react';
import socketService from '../services/socket.service';
import { useSocketStore } from '../store/socket.store';

/**
 * Хук для подписки на прогресс конкретной задачи парсинга
 */
export const useTaskSocket = (taskId: string | null) => {
  const { setTaskProgress, setTaskComplete, setTaskError } = useSocketStore();

  useEffect(() => {
    if (!taskId) return;

    socketService.subscribeToTask(
      taskId,
      (data) => setTaskProgress({
        taskId: data.taskId,
        progress: data.progress,
        parsedReviews: data.parsedReviews,
        totalReviews: data.totalReviews,
        message: data.message
      }),
      (data) => setTaskComplete(taskId, data.totalReviews),
      (data) => setTaskError(taskId, data.error)
    );

    return () => { socketService.unsubscribeFromTask(taskId); };
  }, [taskId, setTaskProgress, setTaskComplete, setTaskError]);
};

export default useTaskSocket;
