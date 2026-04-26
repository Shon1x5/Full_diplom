"use strict";
/**
 * Mock redisClient для тестов без реального Redis.
 * Хранит данные в памяти (Map-based hashes).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
exports.mockDictionary = mockDictionary;
exports.clearMockDictionaries = clearMockDictionaries;
const hashes = {};
exports.redisClient = {
    hGet: jest.fn(async (key, field) => {
        return hashes[key]?.[field] ?? null;
    }),
    hSet: jest.fn(async (key, field, value) => {
        if (!hashes[key])
            hashes[key] = {};
        hashes[key][field] = value;
    }),
    hDel: jest.fn(async (key, field) => {
        delete hashes[key]?.[field];
    }),
    hGetAll: jest.fn(async (key) => {
        return hashes[key] ?? {};
    }),
    get: jest.fn(async (_key) => null),
    set: jest.fn(async () => { }),
    del: jest.fn(async () => { }),
};
/** Вспомогательная функция для наполнения mock-словаря в тестах */
function mockDictionary(key, entries) {
    hashes[key] = { ...entries };
}
/** Сброс всех данных между тестами */
function clearMockDictionaries() {
    for (const k of Object.keys(hashes)) {
        delete hashes[k];
    }
}
//# sourceMappingURL=redis.js.map