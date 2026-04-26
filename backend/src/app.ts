// src/app.ts
import express, { Application, json, urlencoded } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import apiRoutes from './routes/index';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

dotenv.config();

const app: Application = express();

// ========================================
// Swagger / OpenAPI документация
// ========================================
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Reviews Analyzer API',
      version: '1.0.0',
      description: 'REST API для системы анализа тональности отзывов маркетплейсов'
    },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: [] // JSDoc-аннотации не используем — spec формируется вручную выше
});

// Документация доступна только в dev
if (process.env.NODE_ENV !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Reviews Analyzer API Docs'
  }));
  logger.info('Swagger UI доступен на /api-docs');
}

// ========================================
// Глобальные middleware
// ========================================
const corsOptions = {
  origin: process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map(o => o.trim())
    : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
  credentials: true
};

// CORS должен быть до helmet и обрабатывать preflight OPTIONS-запросы
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(helmet());

app.use(json({ limit: '10mb' }));
app.use(urlencoded({ extended: true, limit: '10mb' }));

// Логгер запросов
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// ========================================
// Подключение всех маршрутов через агрегатор
// ========================================
app.use('/api', apiRoutes);

// ========================================
// Обработка ошибок (ДОЛЖЕН БЫТЬ ПОСЛЕДНИМ)
// ========================================
app.use(errorHandler);

export default app;
