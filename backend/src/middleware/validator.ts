// src/middleware/validator.ts
import { Request, Response, NextFunction } from 'express';
import { ApiError } from './errorHandler';

// Типы для валидации
type ValidationRule = {
  field: string;
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'email' | 'url';
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
  message?: string;
};

export const validate = (rules: ValidationRule[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const errors: string[] = [];

      for (const rule of rules) {
        const value = req.body[rule.field];

        // Проверка на обязательность
        if (rule.required && (value === undefined || value === null || value === '')) {
          errors.push(rule.message || `Поле "${rule.field}" обязательно для заполнения`);
          continue;
        }

        // Если значение не обязательное и отсутствует, пропускаем
        if (!rule.required && (value === undefined || value === null || value === '')) {
          continue;
        }

        // Проверка типа
        if (rule.type && value !== undefined) {
          switch (rule.type) {
            case 'email':
              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              if (!emailRegex.test(String(value))) {
                errors.push(rule.message || `Поле "${rule.field}" должно быть корректным email`);
              }
              break;
            case 'url':
              try {
                new URL(String(value));
              } catch {
                errors.push(rule.message || `Поле "${rule.field}" должно быть корректным URL`);
              }
              break;
            case 'number':
              if (isNaN(Number(value))) {
                errors.push(rule.message || `Поле "${rule.field}" должно быть числом`);
              }
              break;
            case 'string':
              if (typeof value !== 'string') {
                errors.push(rule.message || `Поле "${rule.field}" должно быть строкой`);
              }
              break;
          }
        }

        // Проверка минимальной длины
        if (rule.min !== undefined && String(value).length < rule.min) {
          errors.push(rule.message || `Поле "${rule.field}" должно содержать минимум ${rule.min} символов`);
        }

        // Проверка максимальной длины
        if (rule.max !== undefined && String(value).length > rule.max) {
          errors.push(rule.message || `Поле "${rule.field}" должно содержать максимум ${rule.max} символов`);
        }

        // Проверка по регулярному выражению
        if (rule.pattern && !rule.pattern.test(String(value))) {
          errors.push(rule.message || `Поле "${rule.field}" имеет неверный формат`);
        }

        // Кастомная проверка
        if (rule.custom && !rule.custom(value)) {
          errors.push(rule.message || `Поле "${rule.field}" не прошло валидацию`);
        }
      }

      if (errors.length > 0) {
        throw new ApiError(400, errors.join('. '));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Готовые схемы валидации для часто используемых случаев
export const validationSchemas = {
  // Валидация регистрации
  register: [
    { field: 'email', required: true, type: 'email' as const, message: 'Корректный email обязателен' },
    { field: 'password', required: true, type: 'string' as const, min: 6, message: 'Пароль должен содержать минимум 6 символов' },
    { field: 'name', required: false, type: 'string' as const, min: 2, message: 'Имя должно содержать минимум 2 символа' }
  ],

  // Валидация логина
  login: [
    { field: 'email', required: true, type: 'email' as const, message: 'Введите корректный email' },
    { field: 'password', required: true, type: 'string' as const, message: 'Введите пароль' }
  ],

  // Валидация запуска парсинга
  startParsing: [
    { field: 'productUrl', required: true, type: 'url' as const, message: 'Введите корректный URL товара' },
    { field: 'marketplace', required: true, type: 'string' as const, message: 'Укажите маркетплейс' }
  ],

  // Валидация добавления слова в словарь
  addDictionaryWord: [
    { field: 'word', required: true, type: 'string' as const, min: 1, message: 'Слово не может быть пустым' },
    { field: 'type', required: true, type: 'string' as const, message: 'Укажите тип словаря' }
  ]
};