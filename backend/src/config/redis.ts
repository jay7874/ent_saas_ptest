import Redis from 'ioredis';
import logger from '../utils/logger';

// In-memory cache fallback for when Redis is unavailable
const memoryCache = new Map<string, { value: string, expires: number }>();

const isRedisAvailable = process.env.REDIS_ENABLED !== 'false';

export const redis = isRedisAvailable 
  ? new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
      lazyConnect: true,
      retryStrategy: (times: number) => {
        if (times > 3) {
          logger.warn('Redis connection failed after 3 retries. Falling back to in-memory cache.');
          return null; // Stop retrying
        }
        return Math.min(times * 100, 2000);
      },
    })
  : null;

if (redis) {
  redis.on('connect', () => logger.info('Redis connected'));
  redis.on('error', (err: Error) => {
    if (err.message.includes('ECONNREFUSED')) {
      logger.warn('Redis connection refused. Using in-memory fallback.');
    } else {
      logger.error('Redis error', err);
    }
  });
}

export const CACHE_TTL = {
  SHORT: 60,        // 1 minute
  MEDIUM: 300,      // 5 minutes
  LONG: 3600,       // 1 hour
};

export const cacheGet = async (key: string): Promise<unknown | null> => {
  try {
    if (redis && redis.status === 'ready') {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    }
    
    // In-memory fallback
    const item = memoryCache.get(key);
    if (item && item.expires > Date.now()) {
      return JSON.parse(item.value);
    } else if (item) {
      memoryCache.delete(key);
    }
    return null;
  } catch (err: any) {
    logger.warn('Cache get error', { key, err: err.message });
    return null;
  }
};

export const cacheSet = async (key: string, value: unknown, ttl: number = CACHE_TTL.MEDIUM): Promise<void> => {
  try {
    const stringValue = JSON.stringify(value);
    if (redis && redis.status === 'ready') {
      await redis.setex(key, ttl, stringValue);
    } else {
      // In-memory fallback
      memoryCache.set(key, {
        value: stringValue,
        expires: Date.now() + (ttl * 1000)
      });
    }
  } catch (err: any) {
    logger.warn('Cache set error', { key, err: err.message });
  }
};

export const cacheDel = async (key: string): Promise<void> => {
  try {
    if (redis && redis.status === 'ready') {
      await redis.del(key);
    } else {
      memoryCache.delete(key);
    }
  } catch (err: any) {
    logger.warn('Cache del error', { key, err: err.message });
  }
};

export const cacheDelPattern = async (pattern: string): Promise<void> => {
  try {
    if (redis && redis.status === 'ready') {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } else {
      // Simple pattern matching for in-memory fallback (supporting basic * suffix)
      const regexPattern = pattern.replace(/\*/g, '.*');
      const regex = new RegExp(`^${regexPattern}$`);
      for (const key of memoryCache.keys()) {
        if (regex.test(key)) {
          memoryCache.delete(key);
        }
      }
    }
  } catch (err: any) {
    logger.warn('Cache del pattern error', { pattern, err: err.message });
  }
};
