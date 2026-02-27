import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

export const redisClient = createClient({
  url: redisUrl,
  password: process.env.REDIS_PASSWORD || undefined
});

redisClient.on('connect', () => console.log('✅ Connected to Redis'));
redisClient.on('error', (err) => console.error('❌ Redis error:', err));

export const connectRedis = async () => {
  await redisClient.connect();
};

export const getRedisKey = async (key: string) => {
  return await redisClient.get(key);
};

export const setRedisKey = async (key: string, value: string, ttl?: number) => {
  if (ttl) {
    await redisClient.setEx(key, ttl, value);
  } else {
    await redisClient.set(key, value);
  }
};