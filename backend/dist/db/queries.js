"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dbQueries = void 0;
const database_1 = require("../config/database");
exports.dbQueries = {
    // Users
    async createUser(email, hashedPassword, role = 'user') {
        const { rows } = await database_1.pool.query(`INSERT INTO users (email, password, role) 
       VALUES ($1, $2, $3) 
       RETURNING id, email, role, created_at`, [email, hashedPassword, role]);
        return rows[0];
    },
    async findUserByEmail(email) {
        const { rows } = await database_1.pool.query('SELECT * FROM users WHERE email = $1', [email]);
        return rows[0] || null;
    },
    async findUserById(id) {
        const { rows } = await database_1.pool.query('SELECT id, email, role, created_at FROM users WHERE id = $1', [id]);
        return rows[0] || null;
    },
    // Products
    async createProduct(marketplace, productUrl, productName, productExternalId) {
        const { rows } = await database_1.pool.query(`INSERT INTO products (marketplace, product_url, product_name, product_external_id) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *`, [marketplace, productUrl, productName || null, productExternalId || null]);
        return rows[0];
    },
    async getProductById(id) {
        const { rows } = await database_1.pool.query('SELECT * FROM products WHERE id = $1', [id]);
        return rows[0] || null;
    },
    async updateProduct(productId, data) {
        const updates = [];
        const params = [productId];
        let paramIndex = 2;
        if (data.product_name !== undefined) {
            updates.push(`product_name = $${paramIndex++}`);
            params.push(data.product_name);
        }
        if (data.product_external_id !== undefined) {
            updates.push(`product_external_id = $${paramIndex++}`);
            params.push(data.product_external_id);
        }
        if (updates.length === 0)
            return;
        updates.push(`updated_at = NOW()`);
        await database_1.pool.query(`UPDATE products SET ${updates.join(', ')} WHERE id = $1`, params);
    },
    // Reviews
    async createReview(review) {
        const { rows } = await database_1.pool.query(`INSERT INTO reviews 
       (product_id, author, rating, text, review_date, sentiment, sentiment_score) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING *`, [review.product_id, review.author, review.rating, review.text, review.review_date,
            review.sentiment, review.sentiment_score]);
        return rows[0];
    },
    async getReviewsByProductId(productId, limit = 100, offset = 0, sentiment) {
        let query = 'SELECT * FROM reviews WHERE product_id = $1';
        const params = [productId];
        if (sentiment) {
            query += ' AND sentiment = $2';
            params.push(sentiment);
        }
        query += ' ORDER BY review_date DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
        params.push(limit, offset);
        const { rows } = await database_1.pool.query(query, params);
        return rows;
    },
    // Parsing Tasks
    async createParsingTask(userId, productId) {
        const { rows } = await database_1.pool.query(`INSERT INTO parsing_tasks (user_id, product_id, status) 
       VALUES ($1, $2, 'pending') 
       RETURNING *`, [userId, productId]);
        return rows[0];
    },
    // 🔥 НОВЫЙ МЕТОД - updateParsingTask (с объектом параметров)
    async updateParsingTask(taskId, updates) {
        const updateFields = [];
        const params = [taskId];
        let paramIndex = 2;
        if (updates.progress !== undefined) {
            updateFields.push(`progress = $${paramIndex++}`);
            params.push(updates.progress);
        }
        if (updates.parsed_reviews !== undefined) {
            updateFields.push(`parsed_reviews = $${paramIndex++}`);
            params.push(updates.parsed_reviews);
        }
        if (updates.total_reviews !== undefined) {
            updateFields.push(`total_reviews = $${paramIndex++}`);
            params.push(updates.total_reviews);
        }
        if (updates.status) {
            updateFields.push(`status = $${paramIndex++}`);
            params.push(updates.status);
            if (updates.status === 'completed' || updates.status === 'failed') {
                updateFields.push(`completed_at = NOW()`);
            }
        }
        if (updates.error !== undefined) {
            updateFields.push(`error = $${paramIndex++}`);
            params.push(updates.error);
        }
        updateFields.push(`updated_at = NOW()`);
        if (updateFields.length === 1)
            return; // только updated_at
        await database_1.pool.query(`UPDATE parsing_tasks SET ${updateFields.join(', ')} WHERE id = $1`, params);
    },
    // Существующий метод (оставляем для совместимости)
    async updateParsingTaskProgress(taskId, progress, parsedReviews, status) {
        const updates = [];
        const params = [taskId];
        let paramIndex = 2;
        if (progress !== undefined) {
            updates.push(`progress = $${paramIndex++}`);
            params.push(progress);
        }
        if (parsedReviews !== undefined) {
            updates.push(`parsed_reviews = $${paramIndex++}`);
            params.push(parsedReviews);
        }
        if (status) {
            updates.push(`status = $${paramIndex++}`);
            params.push(status);
            if (status === 'completed' || status === 'failed') {
                updates.push(`completed_at = NOW()`);
            }
        }
        updates.push(`updated_at = NOW()`);
        await database_1.pool.query(`UPDATE parsing_tasks SET ${updates.join(', ')} WHERE id = $1`, params);
    },
    async getParsingTaskById(taskId) {
        const { rows } = await database_1.pool.query('SELECT * FROM parsing_tasks WHERE id = $1', [taskId]);
        return rows[0] || null;
    },
    async getUserTasks(userId) {
        const { rows } = await database_1.pool.query('SELECT * FROM parsing_tasks WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
        return rows;
    },
    // Dictionaries
    async addDictionaryWord(type, word, weight = 1.0) {
        await database_1.pool.query(`INSERT INTO dictionaries (type, word, weight) 
       VALUES ($1, $2, $3) 
       ON CONFLICT (type, word) 
       DO UPDATE SET weight = $3, updated_at = NOW()`, [type, word, weight]);
    },
    async getDictionaryWords(type) {
        const { rows } = await database_1.pool.query('SELECT word, weight FROM dictionaries WHERE type = $1 ORDER BY word', [type]);
        return rows;
    },
    async deleteDictionaryWord(type, word) {
        await database_1.pool.query('DELETE FROM dictionaries WHERE type = $1 AND word = $2', [type, word]);
    }
};
//# sourceMappingURL=queries.js.map