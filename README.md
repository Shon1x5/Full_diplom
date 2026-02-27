# Инструкция по запуску бэкенда

## Предварительные требования

- Docker Desktop установлен и запущен
- Порты 3000, 5432, 6379 свободны

## Быстрый старт

### 1. Сборка образов

```bash
cd Analysis
docker-compose build
```

### 2. Запуск инфраструктуры

```bash
# Запуск PostgreSQL и Redis
docker-compose up -d postgres redis

# Проверка статуса (должны быть healthy)
docker ps
```

### 3. Инициализация базы данных

```bash
# Выполнение миграций и создание тестового админа
docker-compose up db_init

# Должно появиться сообщение:
# ✅ Database schema initialized
# ✅ Default admin created: admin@example.com / admin123
```

### 4. Запуск backend

```bash
docker-compose up -d backend
```

## Проверка работы

```bash
# Просмотр логов
docker logs reviews_backend

# Проверка статуса всех сервисов
docker-compose ps
```

## Остановка

```bash
# Остановка всех контейнеров
docker-compose down

# Остановка с удалением volumes (БД будет очищена)
docker-compose down -v
```

## Доступ к сервисам

- **Backend API**: http://localhost:3000
- **PostgreSQL**: localhost:5432
  - DB: `reviews_analyzer`
  - User: `postgres`
  - Password: `postgres`
- **Redis**: localhost:6379

## Тестовый админ

После инициализации БД доступен тестовый аккаунт:
- Email: `admin@example.com`
- Password: `admin123`

## Переменные окружения

Настройки в файле `.env` (для локальной разработки).
В Docker используются переменные из `docker-compose.yml`.

## Troubleshooting

### Backend перезапускается
Проверьте логи: `docker logs reviews_backend`

### PostgreSQL не запускается
```bash
# Проверка healthcheck
docker inspect reviews_postgres | grep -A 5 Health
```

### Порты заняты
```bash
# Проверка занятых портов
netstat -ano | findstr "3000\|5432\|6379"
```

### Пересборка после изменений
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```
