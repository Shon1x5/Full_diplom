// src/app.ts
import express, { Application, json, urlencoded } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import http from 'http';

// Импорт маршрутов (пока они пустые, но мы их скоро напишем)
import authRoutes from './routes/auth';
import analyticsRoutes from './routes/analytics';
import dictionaryRoutes from './routes/dictionary';
import exportRoutes from './routes/export';
import parsingRoutes from './routes/parsing';

// Импорт конфигураций и мидлваров
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

// Загружаем переменные окружения
dotenv.config();

// Создаем Express приложение
const app: Application = express();

// Создаем HTTP сервер (нужен для Socket.IO)
const server = http.createServer(app);

// Настройка Socket.IO (пока без логики)
export const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000', // URL вашего фронтенда
    credentials: true,
  },
});

// ========================================
// Глобальные middleware
// ========================================

// Безопасность HTTP-заголовков
app.use(helmet());

// Настройка CORS (разрешаем запросы с фронтенда)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Парсинг JSON и URL-encoded тел запросов
app.use(json({ limit: '10mb' }));
app.use(urlencoded({ extended: true, limit: '10mb' }));

// Простой логгер для всех запросов (можно заменить на morgan)
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// ========================================
// Подключение маршрутов
// ========================================
// Префикс /api для всех маршрутов
app.use('/api/auth', authRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/dictionaries', dictionaryRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/parsing', parsingRoutes);

// Базовый роут для проверки работы сервера
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// ========================================
// Middleware для обработки ошибок (ДОЛЖЕН БЫТЬ ПОСЛЕДНИМ)
// ========================================
app.use(errorHandler);

// ========================================
// Запуск сервера и подключение Socket.IO
// ========================================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
  logger.info(`API доступно по адресу http://localhost:${PORT}/api`);

  // Здесь позже будем инициализировать сокеты
  // import('./sockets').then((module) => module.initSocket(io));
});

export default app;