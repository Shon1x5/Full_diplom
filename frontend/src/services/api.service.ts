// src/services/api.service.ts
import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// В продакшне (Docker) REACT_APP_API_URL пустая → '' → nginx проксирует /api/ на backend
// В dev REACT_APP_API_URL=http://localhost:3000 → прямое подключение
const BASE_URL = process.env.REACT_APP_API_URL ?? 'http://localhost:3000';

const api: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' }
});

// Запрос: вставляем JWT если есть
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

// Ответ: при 401 — очищаем хранилище и на логин (только если не на странице логина)
api.interceptors.response.use(
  (res: AxiosResponse) => res,
  error => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
