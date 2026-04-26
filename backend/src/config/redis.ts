import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

export let redisAvailable = false;

export const redisClient = createClient({
  url: redisUrl,
  password: process.env.REDIS_PASSWORD || undefined,
  socket: {
    reconnectStrategy: false // отключаем автоматический реконнект
  }
});

redisClient.on('error', () => {
  // Подавляем ошибки — Redis опционален
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
    redisAvailable = true;
    console.log('✅ Redis connected');
  } catch {
    console.warn('⚠️  Redis unavailable, continuing without it');
  }
};

export const getRedisKey = async (key: string) => {
  if (!redisAvailable) return null;
  return await redisClient.get(key);
};

export const setRedisKey = async (key: string, value: string, ttl?: number) => {
  if (!redisAvailable) return;
  if (ttl) {
    await redisClient.setEx(key, ttl, value);
  } else {
    await redisClient.set(key, value);
  }
};
