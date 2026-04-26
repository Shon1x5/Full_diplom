# ---- 1. Этап сборки ----
FROM node:20-alpine AS builder

WORKDIR /backend

# Копируем файлы зависимостей
COPY package*.json ./
COPY backend/tsconfig.json ./

# Устанавливаем все зависимости (включая dev)
RUN npm install --legacy-peer-deps

# Копируем исходный код
COPY backend/src/ ./src/
COPY backend/scripts/ ./scripts/
COPY backend/src/dictionaries/ ./src/dictionaries/

# Собираем проект
RUN npx tsc -p tsconfig.json

# Удаляем dev-зависимости
RUN npm prune --omit=dev

# ---- 2. Этап production ----
FROM node:20-alpine

WORKDIR /backend

# Копируем собранный код и зависимости из builder (без повторной установки)
COPY --from=builder /backend/dist ./dist
COPY --from=builder /backend/package*.json ./
COPY --from=builder /backend/node_modules ./node_modules
COPY --from=builder /backend/src/db/schema.sql ./dist/db/
COPY --from=builder /backend/src/dictionaries/ ./dist/dictionaries/

# Создаем пользователя без прав root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["node", "dist/server.js"]
