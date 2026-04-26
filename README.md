# Reviews Analyzer — Система анализа тональности отзывов

Веб-приложение для парсинга и анализа тональности отзывов с маркетплейсов **Wildberries**, **Ozon** и **Яндекс.Маркет**.

## Стек

| Уровень | Технологии |
|---------|-----------|
| Backend | Node.js 18, Express, TypeScript, Socket.IO |
| Frontend | React 18, TypeScript, Chart.js, Zustand |
| БД | PostgreSQL 15 |
| Кэш / очереди | Redis 7 |
| Деплой | Docker, Docker Compose, nginx |

---

## Быстрый старт (Docker)

### 1. Клонировать и настроить окружение

```bash
cd Analysis
cp .env.example .env          # отредактируйте JWT_SECRET
cp frontend/.env.example frontend/.env
```

### 2. Собрать образы

```bash
docker-compose build
```

### 3. Запустить инфраструктуру (PostgreSQL + Redis)

```bash
docker-compose up -d postgres redis

# Дождаться статуса healthy
docker-compose ps
```

### 4. Инициализировать базу данных и словари

```bash
docker-compose up db_init
# Ожидаемый вывод:
# ✅ Database schema initialized
# ✅ Default admin created: admin@example.com / admin123
# ✅ Loaded N words into 'positive' dictionary
# ✅ Loaded N words into 'negative' dictionary
# ...
```

### 5. Запустить backend + frontend

```bash
docker-compose up -d backend frontend
```

**Приложение доступно на http://localhost:80**

---

## Локальный запуск (без Docker, Windows)

### Требования

- Node.js 18+
- PostgreSQL 15+ (установить и запустить)
- Redis (опционально)

### 1. Установка зависимостей

```bash
cd Analysis
npm install
cd frontend && npm install && cd ..
```

### 2. Настройка .env

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=reviews_analyzer
DB_USER=postgres
DB_PASSWORD=ваш_пароль
JWT_SECRET=my-super-secret-key-2026
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

### 3. Создать базу данных

В pgAdmin создай БД `reviews_analyzer`, затем:

```cmd
npm run db:init
```

Admin аккаунт: `admin@example.com` / `admin123`

### 4. Запуск Redis (опционально)

```cmd
docker run -d --name redis -p 6379:6379 redis:alpine
```

### 5. Запуск бэкенда (окно 1)

```cmd
cd Analysis
npm run dev
```

### 6. Запуск фронтенда (окно 2)

```cmd
cd Analysis\frontend
npm start
```

Приложение: `http://localhost:3002`

### Демо-данные

Если парсинг заблокирован (антибот защита маркетплейсов):

- На дашборде нажми **"Загрузить демо-данные"** — 50 отзывов с аналитикой
- Или используй **"Импорт из CSV"**

Формат CSV:

```csv
author,rating,text,date
Иван,5,"Отличный товар!",2024-01-15
Мария,2,"Плохое качество",2024-01-16
```

---

## Локальная разработка (без Docker, универсально)

### Backend

```bash
# Требуются: PostgreSQL, Redis (можно запустить только их через Docker)
docker-compose up -d postgres redis

cd Analysis
npm install
npm run db:init        # инициализация схемы + загрузка словарей
npm run dev            # запуск с hot-reload на :3000
```

### Frontend

```bash
cd Analysis/frontend
npm install
npm start              # запуск на :3001
```

---

## Доступы

| Сервис | URL |
|--------|-----|
| Приложение (production) | http://localhost:80 |
| Backend API (dev) | http://localhost:3000 |
| Swagger UI (dev) | http://localhost:3000/api-docs |
| PostgreSQL | localhost:5433 |
| Redis | localhost:6379 |

### Тестовый аккаунт администратора

```
Email:    admin@example.com
Password: admin123
```

---

## Структура проекта

```
Analysis/
├── backend/
│   └── src/
│       ├── config/          # БД, Redis, JWT
│       ├── controllers/     # HTTP-контроллеры
│       ├── db/              # Схема SQL, запросы
│       ├── dictionaries/    # JSON-словари тональности
│       ├── middleware/       # Auth, rate limit, error handler
│       ├── nlp/             # Анализатор тональности, токенизатор
│       ├── parsers/         # WB, Ozon, Яндекс.Маркет
│       ├── routes/          # Маршруты API
│       ├── services/        # Бизнес-логика
│       └── sockets/         # WebSocket (Socket.IO)
├── frontend/
│   └── src/
│       ├── pages/           # Dashboard, Products, ProductDetail,
│       │                    # Tasks, Dictionaries, Admin, Login
│       ├── services/        # API-клиент, Socket-сервис
│       └── store/           # Zustand (auth, socket)
├── docker-compose.yml
├── Dockerfile               # Backend
└── frontend/
    ├── Dockerfile           # Frontend (React → nginx)
    └── nginx.conf           # Прокси /api → backend
```

---

## API endpoints

| Метод | URL | Описание |
|-------|-----|----------|
| POST | `/api/auth/register` | Регистрация |
| POST | `/api/auth/login` | Вход |
| GET  | `/api/auth/me` | Профиль |
| POST | `/api/parsing/start` | Запустить парсинг |
| GET  | `/api/parsing/tasks` | Задачи пользователя |
| GET  | `/api/parsing/products` | Продукты пользователя |
| GET  | `/api/parsing/results/:id` | Отзывы продукта |
| DELETE | `/api/parsing/tasks/:id` | Отменить задачу |
| GET  | `/api/analytics/summary` | Общая сводка |
| GET  | `/api/analytics/timeline` | Динамика тональностей |
| GET  | `/api/analytics/keywords` | Ключевые слова |
| GET  | `/api/analytics/product/:id` | Аналитика продукта |
| GET  | `/api/export/csv` | Экспорт в CSV |
| GET  | `/api/export/json` | Экспорт в JSON |
| GET  | `/api/dictionaries` | Словари тональности |
| GET  | `/api/admin/users` | Пользователи (admin) |
| GET  | `/api/admin/stats` | Статистика системы (admin) |

Полная документация: **http://localhost:3000/api-docs** (в режиме разработки)

---

## Управление контейнерами

```bash
# Логи
docker logs reviews_backend
docker logs reviews_frontend

# Статус
docker-compose ps

# Остановка
docker-compose down

# Остановка с удалением данных
docker-compose down -v

# Пересборка после изменений
docker-compose down
docker-compose build --no-cache
docker-compose up -d postgres redis
docker-compose up db_init
docker-compose up -d backend frontend
```

---

## Troubleshooting

**Backend перезапускается**
```bash
docker logs reviews_backend
```

**Порты заняты**
```bash
netstat -ano | findstr "80\|3000\|5433\|6379"
```

**PostgreSQL не запускается**
```bash
docker inspect reviews_postgres | grep -A 5 Health
```
