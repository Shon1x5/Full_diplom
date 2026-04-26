// src/services/authService.ts
import bcrypt from 'bcrypt';
import { queries } from '../db/queries';
import { generateToken } from '../config/jwt';
import { CreateUserDTO, LoginDTO, AuthResponse, PublicUser } from '../types';
import { ApiError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const SALT_ROUNDS = 10;

export class AuthService {
  /**
   * Регистрация нового пользователя
   */
  async register(userData: CreateUserDTO): Promise<AuthResponse> {
    // Проверяем — нет ли уже такого email
    const existing = await queries.findUserByEmail(userData.email);
    if (existing) {
      throw new ApiError(409, 'Пользователь с таким email уже существует');
    }

    // Хешируем пароль
    const password_hash = await bcrypt.hash(userData.password, SALT_ROUNDS);

    // Создаём пользователя через слой queries
    const newUser = await queries.createUser({
      email: userData.email,
      password_hash,
      name: userData.name,
      role: 'user'
    });

    // Генерируем JWT
    const token = generateToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role
    });

    logger.info(`Зарегистрирован пользователь: ${newUser.email}`);

    return { user: newUser, token };
  }

  /**
   * Вход пользователя по email + пароль
   */
  async login(dto: LoginDTO): Promise<AuthResponse> {
    // Ищем пользователя с хешем пароля
    const userWithPassword = await queries.findUserByEmailWithPassword(dto.email);
    if (!userWithPassword) {
      throw new ApiError(401, 'Неверный email или пароль');
    }

    // Сравниваем пароль
    const passwordValid = await bcrypt.compare(dto.password, userWithPassword.password_hash);
    if (!passwordValid) {
      throw new ApiError(401, 'Неверный email или пароль');
    }

    // Генерируем JWT
    const token = generateToken({
      userId: userWithPassword.id,
      email: userWithPassword.email,
      role: userWithPassword.role
    });

    // Возвращаем публичные данные (без пароля)
    const { password_hash, ...publicUser } = userWithPassword;

    logger.info(`Пользователь вошёл: ${userWithPassword.email}`);

    return { user: publicUser as PublicUser, token };
  }

  /**
   * Получение профиля текущего пользователя
   */
  async getMe(userId: number): Promise<PublicUser> {
    const user = await queries.findUserById(userId);
    if (!user) {
      throw new ApiError(404, 'Пользователь не найден');
    }
    return user;
  }

  /**
   * Обновление профиля: имя, email, пароль
   */
  async updateProfile(
    userId: number,
    data: { name?: string; email?: string; currentPassword?: string; newPassword?: string }
  ): Promise<PublicUser> {
    const userWithPwd = await queries.findUserByIdWithPassword(userId);
    if (!userWithPwd) throw new ApiError(404, 'Пользователь не найден');

    const updates: { name?: string; email?: string; password_hash?: string } = {};

    if (data.name !== undefined) {
      updates.name = data.name.trim() || userWithPwd.name;
    }

    if (data.email && data.email !== userWithPwd.email) {
      const existing = await queries.findUserByEmail(data.email);
      if (existing) throw new ApiError(409, 'Email уже занят другим пользователем');
      updates.email = data.email.trim().toLowerCase();
    }

    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new ApiError(400, 'Укажите текущий пароль для смены');
      }
      const valid = await bcrypt.compare(data.currentPassword, userWithPwd.password_hash);
      if (!valid) throw new ApiError(401, 'Текущий пароль неверен');
      if (data.newPassword.length < 6) {
        throw new ApiError(400, 'Новый пароль должен содержать минимум 6 символов');
      }
      updates.password_hash = await bcrypt.hash(data.newPassword, SALT_ROUNDS);
    }

    if (Object.keys(updates).length === 0) {
      return userWithPwd as PublicUser;
    }

    const updated = await queries.updateUser(userId, updates);
    if (!updated) throw new ApiError(500, 'Не удалось обновить профиль');

    logger.info(`Пользователь ${userId} обновил профиль`);
    return updated;
  }
}

export const authService = new AuthService();
