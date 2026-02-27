import bcrypt from 'bcrypt';
import { pool } from '../config/database'; // Импорт pool
import { generateToken, TokenPayload } from '../config/jwt';
import { CreateUserDTO, AuthResponse } from '../types';
import { logger } from '../utils/logger';

const SALT_ROUNDS = 10; // Исправлено название

export class AuthService {
    async register(userData: CreateUserDTO): Promise<AuthResponse> {
        const client = await pool.connect(); // ✅ 1. Получаем соединение
        
        try {
            // ✅ 2. Проверяем существующего пользователя по EMAIL
            const existingUser = await client.query(
                'SELECT id FROM users WHERE email = $1',
                [userData.email]
            );

            if (existingUser.rows.length > 0) {
                throw new Error('Пользователь с таким email уже существует');
            }

            // ✅ 3. Хешируем пароль
            const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);

            // ✅ 4. Создаём пользователя - ПРАВИЛЬНЫЙ ЗАПРОС
            const result = await client.query(
                `INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
                 VALUES ($1, $2, $3, $4, 'user', true)
                 RETURNING id, email, first_name, last_name, role, created_at`,
                [userData.email, hashedPassword, userData.firstName, userData.lastName]
            );

            const newUser = result.rows[0];

            // ✅ 5. Генерация JWT - ПРАВИЛЬНО
            const tokenPayload: TokenPayload = {
                userId: newUser.id,      // Берем из newUser
                email: newUser.email,    // Берем из newUser
                role: newUser.role       // Берем из newUser
            };

            const token = generateToken(tokenPayload);

            logger.info(`New user registered: ${newUser.email}`);

            return {
                user: newUser,
                token
            };

        } catch (error) {
            logger.error('Registration error:', error);
            throw error;
        } finally {
            client.release(); // ✅ 6. ВСЕГДА закрываем соединение
        }
    }
}