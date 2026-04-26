// src/store/socket.store.ts
import { create } from 'zustand';

export interface TaskProgress {
  taskId: string;
  progress: number;
  parsedReviews: number;
  totalReviews: number;
  message: string;
  status: 'running' | 'completed' | 'error' | 'idle';
}

interface SocketState {
  connected: boolean;
  activeTask: TaskProgress | null;

  setConnected: (v: boolean) => void;
  setTaskProgress: (data: Partial<TaskProgress>) => void;
  setTaskComplete: (taskId: string, totalReviews: number) => void;
  setTaskError: (taskId: string, error: string) => void;
  clearTask: () => void;
}

export const useSocketStore = create<SocketState>((set) => ({
  connected: false,
  activeTask: null,

  setConnected: (connected) => set({ connected }),

  setTaskProgress: (data) =>
    set((state) => ({
      activeTask: {
        taskId: data.taskId ?? state.activeTask?.taskId ?? '',
        progress: data.progress ?? state.activeTask?.progress ?? 0,
        parsedReviews: data.parsedReviews ?? state.activeTask?.parsedReviews ?? 0,
        totalReviews: data.totalReviews ?? state.activeTask?.totalReviews ?? 0,
        message: data.message ?? '',
        status: 'running'
      }
    })),

  setTaskComplete: (taskId, totalReviews) =>
    set((state) => ({
      activeTask: state.activeTask
        ? { ...state.activeTask, taskId, totalReviews, progress: 100, status: 'completed' }
        : null
    })),

  setTaskError: (taskId, error) =>
    set((state) => ({
      activeTask: state.activeTask
        ? { ...state.activeTask, taskId, message: error, status: 'error' }
        : null
    })),

  clearTask: () => set({ activeTask: null })
}));
