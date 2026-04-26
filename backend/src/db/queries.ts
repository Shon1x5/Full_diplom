// src/db/queries.ts
import { pool } from '../config/database';
import { 
  PublicUser,
  UserWithPassword,
  UserCreate,
  UserUpdate,
  Product, 
  ProductCreate,
  Review, 
  ReviewCreate,
  ParsingTask, 
  ParsingTaskUpdate,
  DictionaryWord
} from '../types';

export const queries = {
  // ========================================
  // Users
  // ========================================
  
  /**
   * Создание нового пользователя
   */
  async createUser(userData: UserCreate): Promise<PublicUser> {
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, name, role) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, email, name, role, created_at`,
      [userData.email, userData.password_hash, userData.name || null, userData.role || 'user']
    );
    return rows[0];
  },

  /**
   * Поиск пользователя по email (с паролем для аутентификации)
   */
  async findUserByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    if (!rows[0]) return null;
    
    const user = rows[0];
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      password_hash: user.password_hash,
      created_at: user.created_at,
      updated_at: user.updated_at
    };
  },

  /**
   * Поиск пользователя по email (публичные данные без пароля)
   */
  async findUserByEmail(email: string): Promise<PublicUser | null> {
    const { rows } = await pool.query(
      'SELECT id, email, name, role, created_at FROM users WHERE email = $1',
      [email]
    );
    return rows[0] || null;
  },

  /**
   * Поиск пользователя по ID (публичные данные без пароля)
   */
  async findUserById(id: number): Promise<PublicUser | null> {
    const { rows } = await pool.query(
      'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Поиск пользователя по ID (с паролем для внутренних операций)
   */
  async findUserByIdWithPassword(id: number): Promise<UserWithPassword | null> {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    if (!rows[0]) return null;
    
    const user = rows[0];
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      password_hash: user.password_hash,
      created_at: user.created_at,
      updated_at: user.updated_at
    };
  },

  /**
   * Обновление данных пользователя
   */
  async updateUser(userId: number, updates: UserUpdate): Promise<PublicUser | null> {
    const setClauses: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Динамически строим SET часть запроса
    const updateFields: (keyof UserUpdate)[] = ['email', 'name', 'password_hash', 'role'];

    updateFields.forEach(field => {
      if (updates[field] !== undefined) {
        setClauses.push(`${field} = $${paramIndex}`);
        values.push(updates[field]);
        paramIndex++;
      }
    });

    if (setClauses.length === 0) return null;

    setClauses.push(`updated_at = NOW()`);
    
    const query = `
      UPDATE users 
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, email, name, role, created_at, updated_at
    `;
    values.push(userId);

    const { rows } = await pool.query(query, values);
    return rows[0] || null;
  },

  /**
   * Получение всех пользователей
   */
  async getAllUsers(): Promise<PublicUser[]> {
    const { rows } = await pool.query(
      'SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC'
    );
    return rows;
  },

  /**
   * Удаление пользователя
   */
  async deleteUser(userId: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM users WHERE id = $1',
      [userId]
    );
    return (rowCount ?? 0) > 0;
  },

  // ========================================
  // Products
  // ========================================

  /**
   * Создание нового продукта
   */
  async createProduct(productData: ProductCreate): Promise<Product> {
    const { rows } = await pool.query(
      `INSERT INTO products 
       (name, brand, external_id, marketplace, url, user_id) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [
        productData.name,
        productData.brand || null,
        productData.external_id,
        productData.marketplace,
        productData.url,
        productData.user_id || null
      ]
    );
    return rows[0];
  },

  /**
   * Поиск продукта по ID
   */
  async findProductById(id: number): Promise<Product | null> {
    const { rows } = await pool.query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Поиск продукта по external_id
   */
  async findProductByExternalId(externalId: string, marketplace: string): Promise<Product | null> {
    const { rows } = await pool.query(
      'SELECT * FROM products WHERE external_id = $1 AND marketplace = $2',
      [externalId, marketplace]
    );
    return rows[0] || null;
  },

  /**
   * Получение продуктов пользователя
   */
  async getProductsByUserId(userId: number): Promise<Product[]> {
    const { rows } = await pool.query(
      'SELECT * FROM products WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return rows;
  },

  /**
   * Обновление продукта
   */
  async updateProduct(
    productId: number, 
    updates: Partial<{
      name: string;
      brand: string;
      external_id: string;
      marketplace: string;
      url: string;
      user_id: number;
    }>
  ): Promise<Product | null> {
    const setClauses: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        setClauses.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (setClauses.length === 0) return null;

    setClauses.push(`updated_at = NOW()`);
    
    const query = `
      UPDATE products 
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    values.push(productId);

    const { rows } = await pool.query(query, values);
    return rows[0] || null;
  },

  /**
   * Удаление продукта
   */
  async deleteProduct(productId: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM products WHERE id = $1',
      [productId]
    );
    return (rowCount ?? 0) > 0;
  },

  // ========================================
  // Reviews
  // ========================================

  /**
   * Создание отзыва
   */
  async createReview(reviewData: ReviewCreate): Promise<Review> {
    const { rows } = await pool.query(
      `INSERT INTO reviews 
       (product_id, external_id, marketplace, author, rating, text, date, 
        sentiment_score, sentiment_label, pros, cons) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
       RETURNING *`,
      [
        reviewData.product_id,
        reviewData.external_id,
        reviewData.marketplace,
        reviewData.author,
        reviewData.rating,
        reviewData.text,
        reviewData.date,
        reviewData.sentiment_score,
        reviewData.sentiment_label,
        reviewData.pros,
        reviewData.cons
      ]
    );
    return rows[0];
  },

  /**
   * Поиск отзыва по external_id
   */
  async findReviewByExternalId(externalId: string, marketplace: string): Promise<Review | null> {
    const { rows } = await pool.query(
      'SELECT * FROM reviews WHERE external_id = $1 AND marketplace = $2',
      [externalId, marketplace]
    );
    return rows[0] || null;
  },

  /**
   * Получение отзывов по продукту
   */
  async getReviewsByProductId(
    productId: number, 
    options: {
      limit?: number;
      offset?: number;
      sentiment?: string;
      startDate?: Date;
      endDate?: Date;
    } = {}
  ): Promise<Review[]> {
    let query = 'SELECT * FROM reviews WHERE product_id = $1';
    const params: any[] = [productId];
    let paramIndex = 2;

    if (options.sentiment) {
      query += ` AND sentiment_label = $${paramIndex++}`;
      params.push(options.sentiment);
    }

    if (options.startDate) {
      query += ` AND date >= $${paramIndex++}`;
      params.push(options.startDate);
    }

    if (options.endDate) {
      query += ` AND date <= $${paramIndex++}`;
      params.push(options.endDate);
    }

    query += ' ORDER BY date DESC';
    
    if (options.limit) {
      query += ` LIMIT $${paramIndex++}`;
      params.push(options.limit);
    }
    
    if (options.offset) {
      query += ` OFFSET $${paramIndex++}`;
      params.push(options.offset);
    }

    const { rows } = await pool.query(query, params);
    return rows;
  },

  /**
   * Количество отзывов по продукту
   */
  async getReviewsCountByProductId(productId: number): Promise<number> {
    const { rows } = await pool.query(
      'SELECT COUNT(*) as count FROM reviews WHERE product_id = $1',
      [productId]
    );
    return parseInt(rows[0].count);
  },

  /**
   * Удаление отзыва
   */
  async deleteReview(reviewId: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM reviews WHERE id = $1',
      [reviewId]
    );
    return (rowCount ?? 0) > 0;
  },

  // ========================================
  // Parsing Tasks
  // ========================================

  /**
   * Создание задачи парсинга
   */
  async createParsingTask(taskData: {
    id: string;
    user_id: number;
    marketplace: string;
    product_url: string;
    status: string;
    progress: number;
    created_at: Date;
    updated_at: Date;
  }): Promise<void> {
    await pool.query(
      `INSERT INTO parsing_tasks 
       (id, user_id, marketplace, product_url, status, progress, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        taskData.id, 
        taskData.user_id, 
        taskData.marketplace, 
        taskData.product_url,
        taskData.status, 
        taskData.progress, 
        taskData.created_at, 
        taskData.updated_at
      ]
    );
  },

  /**
   * Обновление задачи парсинга
   */
  async updateParsingTask(
    taskId: string, 
    updates: ParsingTaskUpdate
  ): Promise<void> {
    const setClauses: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Динамически строим SET часть запроса
    const updateFields: (keyof ParsingTaskUpdate)[] = [
      'status', 'progress', 'parsed_reviews', 'total_reviews', 
      'error', 'completed_at'
    ];

    updateFields.forEach(field => {
      if (updates[field] !== undefined) {
        setClauses.push(`${field} = $${paramIndex}`);
        values.push(updates[field]);
        paramIndex++;
      }
    });

    setClauses.push(`updated_at = NOW()`);

    if (setClauses.length === 1) return; // только updated_at

    const query = `
      UPDATE parsing_tasks 
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
    `;
    values.push(taskId);

    await pool.query(query, values);
  },

  /**
   * Получение задачи по ID
   */
  async getParsingTaskById(taskId: string): Promise<ParsingTask | null> {
    const { rows } = await pool.query(
      'SELECT * FROM parsing_tasks WHERE id = $1',
      [taskId]
    );
    return rows[0] || null;
  },

  /**
   * Получение задач пользователя
   */
  async getUserTasks(userId: number): Promise<ParsingTask[]> {
    const { rows } = await pool.query(
      `SELECT * FROM parsing_tasks 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows;
  },

  /**
   * Получение активных задач
   */
  async getActiveTasks(userId?: number): Promise<ParsingTask[]> {
    let query = `SELECT * FROM parsing_tasks 
                 WHERE status IN ('pending', 'running')`;
    const params: any[] = [];

    if (userId) {
      query += ` AND user_id = $1`;
      params.push(userId);
    }

    query += ` ORDER BY created_at DESC`;

    const { rows } = await pool.query(query, params);
    return rows;
  },

  /**
   * Удаление задачи парсинга
   */
  async deleteParsingTask(taskId: string): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM parsing_tasks WHERE id = $1',
      [taskId]
    );
    return (rowCount ?? 0) > 0;
  },

  // ========================================
  // Dictionaries
  // ========================================

  /**
   * Добавление слова в словарь
   */
  async addDictionaryWord(type: string, word: string, weight: number = 1.0): Promise<void> {
    await pool.query(
      `INSERT INTO dictionaries (type, word, weight) 
       VALUES ($1, $2, $3) 
       ON CONFLICT (type, word) 
       DO UPDATE SET weight = $3, updated_at = NOW()`,
      [type, word, weight]
    );
  },

  /**
   * Получение слов из словаря
   */
  async getDictionaryWords(type: string): Promise<DictionaryWord[]> {
    const { rows } = await pool.query(
      'SELECT word, weight FROM dictionaries WHERE type = $1 ORDER BY word',
      [type]
    );
    return rows;
  },

  /**
   * Получение всех словарей
   */
  async getAllDictionaries(): Promise<Record<string, DictionaryWord[]>> {
    const { rows } = await pool.query(
      'SELECT type, word, weight FROM dictionaries ORDER BY type, word'
    );
    
    const result: Record<string, DictionaryWord[]> = {};
    rows.forEach(row => {
      if (!result[row.type]) {
        result[row.type] = [];
      }
      result[row.type].push({ word: row.word, weight: row.weight });
    });
    
    return result;
  },

  /**
   * Удаление слова из словаря
   */
  async deleteDictionaryWord(type: string, word: string): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM dictionaries WHERE type = $1 AND word = $2',
      [type, word]
    );
    return (rowCount ?? 0) > 0;
  },

  /**
   * Обновление веса слова в словаре
   */
  async updateDictionaryWord(type: string, word: string, weight: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      `UPDATE dictionaries 
       SET weight = $3, updated_at = NOW() 
       WHERE type = $1 AND word = $2`,
      [type, word, weight]
    );
    return (rowCount ?? 0) > 0;
  },

  /**
   * Статистика по словарям
   */
  async getDictionaryStats(): Promise<Record<string, number>> {
    const { rows } = await pool.query(
      `SELECT type, COUNT(*) as count 
       FROM dictionaries 
       GROUP BY type`
    );
    
    const stats: Record<string, number> = {};
    rows.forEach(row => {
      stats[row.type] = parseInt(row.count);
    });
    
    return stats;
  },

  // ========================================
  // Analytics
  // ========================================

  /**
   * Общая статистика
   */
  async getOverallStats(userId?: number): Promise<{
    totalReviews: number;
    totalProducts: number;
    positive: number;
    negative: number;
    neutral: number;
  }> {
    let query = `
      SELECT 
        COUNT(DISTINCT r.id) as total_reviews,
        COUNT(DISTINCT p.id) as total_products,
        COUNT(CASE WHEN r.sentiment_label = 'positive' THEN 1 END) as positive,
        COUNT(CASE WHEN r.sentiment_label = 'negative' THEN 1 END) as negative,
        COUNT(CASE WHEN r.sentiment_label = 'neutral' THEN 1 END) as neutral
      FROM products p
      LEFT JOIN reviews r ON p.id = r.product_id
    `;
    
    const params: any[] = [];
    
    if (userId) {
      query += ` WHERE p.user_id = $1`;
      params.push(userId);
    }

    const { rows } = await pool.query(query, params);
    
    return {
      totalReviews: parseInt(rows[0].total_reviews) || 0,
      totalProducts: parseInt(rows[0].total_products) || 0,
      positive: parseInt(rows[0].positive) || 0,
      negative: parseInt(rows[0].negative) || 0,
      neutral: parseInt(rows[0].neutral) || 0
    };
  },

  /**
   * Тренды тональности по дням
   */
  async getSentimentTrends(startDate: Date, endDate: Date): Promise<Array<{
    date: string;
    positive: number;
    negative: number;
    neutral: number;
  }>> {
    const { rows } = await pool.query(
      `SELECT 
        DATE(date) as date,
        COUNT(CASE WHEN sentiment_label = 'positive' THEN 1 END) as positive,
        COUNT(CASE WHEN sentiment_label = 'negative' THEN 1 END) as negative,
        COUNT(CASE WHEN sentiment_label = 'neutral' THEN 1 END) as neutral
      FROM reviews
      WHERE date BETWEEN $1 AND $2
      GROUP BY DATE(date)
      ORDER BY DATE(date)`,
      [startDate, endDate]
    );
    
    return rows.map(row => ({
      date: row.date instanceof Date ? row.date.toISOString().split('T')[0] : String(row.date).split('T')[0],
      positive: parseInt(row.positive),
      negative: parseInt(row.negative),
      neutral: parseInt(row.neutral)
    }));
  },

  /**
   * Получение последних отзывов
   */
  async getRecentReviews(limit: number = 10, userId?: number): Promise<Review[]> {
    let query = `
      SELECT r.* 
      FROM reviews r
      JOIN products p ON r.product_id = p.id
    `;
    
    const params: any[] = [];
    
    if (userId) {
      query += ` WHERE p.user_id = $1`;
      params.push(userId);
    }
    
    query += ` ORDER BY r.date DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const { rows } = await pool.query(query, params);
    return rows;
  }
};