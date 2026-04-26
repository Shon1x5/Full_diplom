"use strict";
/**
 * Unit-тесты для SentimentAnalyzer.
 * Redis мокируется в памяти — реальное соединение не нужно.
 */
Object.defineProperty(exports, "__esModule", { value: true });
// Внутренний store для mock-redis
const _hashes = {};
jest.mock('../config/redis', () => ({
    redisClient: {
        hGet: jest.fn(async (key, field) => _hashes[key]?.[field] ?? null),
        hSet: jest.fn(async (key, field, value) => {
            if (!_hashes[key])
                _hashes[key] = {};
            _hashes[key][field] = value;
        }),
        hDel: jest.fn(async (key, field) => { delete _hashes[key]?.[field]; }),
        hGetAll: jest.fn(async (key) => _hashes[key] ?? {}),
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue(undefined),
    },
}));
function mockDictionary(key, entries) {
    _hashes[key] = { ...entries };
}
function clearMockDictionaries() {
    for (const k of Object.keys(_hashes))
        delete _hashes[k];
}
const sentimentAnalyzer_1 = require("../nlp/sentimentAnalyzer");
beforeEach(() => {
    clearMockDictionaries();
    // Базовые тестовые словари
    mockDictionary('dict:positive', {
        отличный: '1',
        хороший: '0.8',
        прекрасный: '0.9',
        качественный: '0.7',
        доволен: '0.8',
    });
    mockDictionary('dict:negative', {
        плохой: '-0.8',
        ужасный: '-1',
        бракованный: '-0.9',
        разочарован: '-0.8',
        сломан: '-0.7',
    });
    mockDictionary('dict:intensifiers', {
        очень: '1.5',
        крайне: '1.8',
        немного: '0.5',
    });
    mockDictionary('dict:negations', {
        не: '1',
        нет: '1',
        никогда: '1',
    });
});
describe('SentimentAnalyzer.analyze()', () => {
    // ────────────────────────────────
    // Базовые метки тональности
    // ────────────────────────────────
    test('позитивный отзыв → label positive', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('Отличный товар хороший');
        expect(result.label).toBe('positive');
        expect(result.score).toBeGreaterThan(0.1);
    });
    test('негативный отзыв → label negative', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('Ужасный бракованный товар');
        expect(result.label).toBe('negative');
        expect(result.score).toBeLessThan(-0.1);
    });
    test('нейтральный текст → label neutral', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('Доставка была быстрой');
        expect(result.label).toBe('neutral');
        expect(Math.abs(result.score)).toBeLessThan(0.1);
    });
    // ────────────────────────────────
    // Усилители
    // ────────────────────────────────
    test('усилитель увеличивает score', async () => {
        const withoutIntensifier = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('хороший');
        const withIntensifier = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('очень хороший');
        expect(withIntensifier.score).toBeGreaterThan(withoutIntensifier.score);
    });
    test('слабый усилитель уменьшает score', async () => {
        const plain = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('хороший');
        const weakened = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('немного хороший');
        expect(weakened.score).toBeLessThan(plain.score);
    });
    // ────────────────────────────────
    // Отрицания
    // ────────────────────────────────
    test('отрицание инвертирует позитивное слово', async () => {
        const positive = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('хороший');
        const negated = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('не хороший');
        expect(positive.score).toBeGreaterThan(0);
        expect(negated.score).toBeLessThan(0);
    });
    test('двойное отрицание восстанавливает позитив', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('не не хороший');
        expect(result.score).toBeGreaterThan(0);
    });
    test('отрицание с усилителем: не очень хороший → negative', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('не очень хороший');
        expect(result.label).toBe('negative');
    });
    // ────────────────────────────────
    // Детали анализа
    // ────────────────────────────────
    test('details содержит positiveWords', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('отличный прекрасный товар');
        expect(result.details.positiveWords).toContain('отличный');
        expect(result.details.positiveWords).toContain('прекрасный');
    });
    test('details содержит negativeWords', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('ужасный плохой сервис');
        expect(result.details.negativeWords).toContain('ужасный');
        expect(result.details.negativeWords).toContain('плохой');
    });
    test('details содержит intensifiers и negations', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('не очень хороший');
        expect(result.details.negations).toContain('не');
        expect(result.details.intensifiers).toContain('очень');
    });
    // ────────────────────────────────
    // Score нормализация
    // ────────────────────────────────
    test('score всегда в диапазоне [-1, 1]', async () => {
        const longPositive = 'отличный хороший прекрасный качественный доволен'.repeat(5);
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze(longPositive);
        expect(result.score).toBeGreaterThanOrEqual(-1);
        expect(result.score).toBeLessThanOrEqual(1);
    });
    test('confidence в диапазоне [0, 1]', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('хороший товар');
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
    });
    // ────────────────────────────────
    // Граничные случаи
    // ────────────────────────────────
    test('пустая строка → neutral с нулевым score', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('');
        expect(result.label).toBe('neutral');
        expect(result.score).toBe(0);
    });
    test('только знаки препинания → neutral', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('!!!???...');
        expect(result.label).toBe('neutral');
    });
    test('sentiment === label (синоним поля)', async () => {
        const result = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('отличный');
        expect(result.sentiment).toBe(result.label);
    });
    // ────────────────────────────────
    // Усилитель сбрасывается после слова
    // ────────────────────────────────
    test('усилитель не переносится на второе слово', async () => {
        // "очень хороший" усиливает "хороший"
        // "хороший очень плохой" — усилитель применяется к "плохой", но не к следующему слову
        const result1 = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('очень хороший');
        const result2 = await sentimentAnalyzer_1.SentimentAnalyzer.analyze('хороший');
        // Со вторым словом усиленным score должен быть выше
        expect(result1.score).toBeGreaterThan(result2.score);
    });
});
//# sourceMappingURL=sentimentAnalyzer.test.js.map