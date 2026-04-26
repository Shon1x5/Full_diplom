
-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  role VARCHAR(20) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица продуктов
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(500),
  brand VARCHAR(255),
  external_id VARCHAR(100),
  marketplace VARCHAR(50) NOT NULL,
  url TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица отзывов
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  external_id VARCHAR(255),
  marketplace VARCHAR(50),
  author VARCHAR(255),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  text TEXT,
  date DATE,
  sentiment_score DECIMAL(5,2),
  sentiment_label VARCHAR(20),
  pros TEXT,
  cons TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица задач парсинга
CREATE TABLE IF NOT EXISTS parsing_tasks (
  id VARCHAR(255) PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  marketplace VARCHAR(50),
  product_url TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  parsed_reviews INTEGER DEFAULT 0,
  error TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица словарей
CREATE TABLE IF NOT EXISTS dictionaries (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  word VARCHAR(255) NOT NULL,
  weight DECIMAL(3,2) DEFAULT 1.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(type, word)
);

-- Миграции: добавляем колонки если их нет (для совместимости со старыми БД)
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS sentiment_score DECIMAL(5,2);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS sentiment_label VARCHAR(20);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS pros TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS cons TEXT;

-- Индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_sentiment ON reviews(sentiment_label);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_date ON reviews(date);
CREATE INDEX IF NOT EXISTS idx_products_user_id ON products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_external ON products(external_id, marketplace);
CREATE INDEX IF NOT EXISTS idx_parsing_tasks_user_id ON parsing_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_parsing_tasks_status ON parsing_tasks(status);
CREATE INDEX IF NOT EXISTS idx_dictionaries_type ON dictionaries(type);
