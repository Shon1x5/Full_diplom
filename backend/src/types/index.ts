// src/types/index.ts

export interface User {
  id: number;
  email: string;
  password_hash?: string;
  name?: string;
  role: 'user' | 'admin';
  created_at: Date;
  updated_at?: Date;
}

export interface UserCreate {
  email: string;
  password_hash: string;
  name?: string;
  role?: string;
}

export interface Product {
  id: number;
  name: string;
  brand?: string;
  external_id: string;
  marketplace: string;
  url: string;
  user_id?: number;
  created_at: Date;
  updated_at?: Date;
}

export interface ProductCreate {
  name: string;
  brand?: string;
  external_id: string;
  marketplace: string;
  url: string;
  user_id?: number;
}

export interface Review {
  id: number;
  product_id: number;
  external_id?: string;
  marketplace: string;
  author: string;
  rating: number;
  text: string;
  date: Date;
  sentiment_score: number;
  sentiment_label: 'positive' | 'negative' | 'neutral';
  pros?: string;
  cons?: string;
  created_at: Date;
}

export interface ReviewCreate {
  product_id: number;
  external_id?: string | null;
  marketplace: string;
  author: string;
  rating: number;
  text: string;
  date: Date;
  sentiment_score: number;
  sentiment_label: 'positive' | 'negative' | 'neutral';
  pros?: string | null;
  cons?: string | null;
}

export interface ParsingTask {
  id: string;
  user_id: number;
  marketplace: string;
  product_url: string;
  product_id?: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  parsed_reviews: number;
  total_reviews: number;
  error?: string;
  created_at: Date;
  updated_at: Date;
  completed_at?: Date;
}

export interface ParsingTaskUpdate {
  status?: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress?: number;
  parsed_reviews?: number;
  total_reviews?: number;
  error?: string | null;
  completed_at?: Date | null;
}

export interface DictionaryWord {
  word: string;
  weight: number;
}

export interface SentimentResult {
  score: number;
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number;
  details?: {
    positiveWords: string[];
    negativeWords: string[];
    intensifiers: string[];
    negations: string[];
  };
}

export interface TimeSeriesPoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
  total: number;
}

export interface AnalyticsResult {
  productId: number;
  productName: string;
  totalReviews: number;
  averageRating: number;
  sentimentDistribution: {
    positive: number;
    negative: number;
    neutral: number;
  };
  timeline: TimeSeriesPoint[];
  commonWords: Array<{ word: string; count: number }>;
}

// src/types/index.ts

// Публичный пользователь (без пароля)
export interface PublicUser {
  id: number;
  email: string;
  name?: string;
  role: 'user' | 'admin';
  created_at: Date;
  updated_at?: Date;
}

// Полный пользователь (с паролем для внутренних операций)
export interface UserWithPassword extends PublicUser {
  password_hash: string;
}

// Для создания пользователя
export interface UserCreate {
  email: string;
  password_hash: string;
  name?: string;
  role?: string;
}

// Для обновления пользователя
export interface UserUpdate {
  email?: string;
  name?: string;
  password_hash?: string;
  role?: string;
}

// Существующий User оставляем для обратной совместимости,
// но помечаем что пароль может отсутствовать
export interface User {
  id: number;
  email: string;
  password_hash?: string;  // опционально для публичных данных
  name?: string;
  role: 'user' | 'admin';
  created_at: Date;
  updated_at?: Date;
}

export type DictionaryType = 'positive' | 'negative' | 'intensifier' | 'negation';

export interface DictionaryEntry {
  id: number;
  word: string;
  type: DictionaryType;
  weight: number;
  created_at: Date;
}

export interface CreateDictionaryEntryDTO {
  word: string;
  type: DictionaryType;
  weight?: number;
}