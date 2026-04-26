/**
 * Mock redisClient для тестов без реального Redis.
 * Хранит данные в памяти (Map-based hashes).
 */

const hashes: Record<string, Record<string, string>> = {};

export const redisClient = {
  hGet: jest.fn(async (key: string, field: string): Promise<string | null> => {
    return hashes[key]?.[field] ?? null;
  }),
  hSet: jest.fn(async (key: string, field: string, value: string): Promise<void> => {
    if (!hashes[key]) hashes[key] = {};
    hashes[key][field] = value;
  }),
  hDel: jest.fn(async (key: string, field: string): Promise<void> => {
    delete hashes[key]?.[field];
  }),
  hGetAll: jest.fn(async (key: string): Promise<Record<string, string>> => {
    return hashes[key] ?? {};
  }),
  get: jest.fn(async (_key: string): Promise<string | null> => null),
  set: jest.fn(async (): Promise<void> => {}),
  del: jest.fn(async (): Promise<void> => {}),
};

/** Вспомогательная функция для наполнения mock-словаря в тестах */
export function mockDictionary(
  key: string,
  entries: Record<string, string>
): void {
  hashes[key] = { ...entries };
}

/** Сброс всех данных между тестами */
export function clearMockDictionaries(): void {
  for (const k of Object.keys(hashes)) {
    delete hashes[k];
  }
}
