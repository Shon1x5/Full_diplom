# ---- 1. Этап сборки ----
FROM node:18-alpine AS builder

WORKDIR /backend

# Копируем файлы зависимостей
COPY package*.json ./
COPY backend/tsconfig.json ./

# Устанавливаем все зависимости (включая dev)
RUN npm ci

# Копируем исходный код
COPY backend/src/ ./src/
COPY backend/scripts/ ./scripts/

# Собираем проект
RUN npm run build

# ---- 2. Этап production ----
FROM node:18-alpine

WORKDIR /backend

# Копируем собранный код из этапа сборки
COPY --from=builder /backend/dist ./dist
COPY --from=builder /backend/package*.json ./
COPY --from=builder /backend/src/db/schema.sql ./dist/db/

# Устанавливаем только production зависимости
RUN npm ci --only=production && npm cache clean --force

# Создаем пользователя без прав root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["node", "dist/server.js"]
