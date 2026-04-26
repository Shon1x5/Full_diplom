/**
 * Mock redisClient для тестов без реального Redis.
 * Хранит данные в памяти (Map-based hashes).
 */
export declare const redisClient: {
    hGet: jest.Mock<Promise<string | null>, [key: string, field: string], any>;
    hSet: jest.Mock<Promise<void>, [key: string, field: string, value: string], any>;
    hDel: jest.Mock<Promise<void>, [key: string, field: string], any>;
    hGetAll: jest.Mock<Promise<Record<string, string>>, [key: string], any>;
    get: jest.Mock<Promise<string | null>, [_key: string], any>;
    set: jest.Mock<Promise<void>, [], any>;
    del: jest.Mock<Promise<void>, [], any>;
};
/** Вспомогательная функция для наполнения mock-словаря в тестах */
export declare function mockDictionary(key: string, entries: Record<string, string>): void;
/** Сброс всех данных между тестами */
export declare function clearMockDictionaries(): void;
//# sourceMappingURL=redis.d.ts.map