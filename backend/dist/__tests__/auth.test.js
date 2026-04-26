"use strict";
/**
 * Интеграционные тесты для /api/auth/*
 *
 * БД и Redis мокируются — реальные соединения не нужны.
 * supertest поднимает Express-приложение in-process.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ── Моки должны объявляться ДО импортов модулей, которые их используют ──
jest.mock('../db/queries', () => ({
    queries: {
        findUserByEmail: jest.fn(),
        findUserByEmailWithPassword: jest.fn(),
        createUser: jest.fn(),
        findUserById: jest.fn(),
    },
}));
jest.mock('../config/redis', () => ({
    redisClient: {
        hGet: jest.fn().mockResolvedValue(null),
        hSet: jest.fn().mockResolvedValue(undefined),
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue(undefined),
    },
}));
// Мокируем logger, чтобы не засорять вывод тестов
jest.mock('../utils/logger', () => ({
    logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));
const supertest_1 = __importDefault(require("supertest"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const app_1 = __importDefault(require("../app"));
const queries_1 = require("../db/queries");
const mockQueries = queries_1.queries;
// Вспомогательная фабрика «пользователь из БД»
const makeDbUser = (overrides = {}) => ({
    id: 1,
    email: 'test@example.com',
    name: 'Тестовый Пользователь',
    role: 'user',
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
});
beforeEach(() => {
    jest.clearAllMocks();
});
// ═══════════════════════════════════════════════════
// POST /api/auth/register
// ═══════════════════════════════════════════════════
describe('POST /api/auth/register', () => {
    test('успешная регистрация → 201 + token', async () => {
        mockQueries.findUserByEmail.mockResolvedValue(null); // email свободен
        mockQueries.createUser.mockResolvedValue(makeDbUser());
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({ email: 'test@example.com', password: 'password123' });
        expect(res.status).toBe(201);
        expect(res.body.data).toHaveProperty('token');
        expect(res.body.data.user).toMatchObject({ email: 'test@example.com' });
        // Пароль не должен утекать
        expect(res.body.data.user).not.toHaveProperty('password_hash');
    });
    test('дублирующийся email → 409', async () => {
        mockQueries.findUserByEmail.mockResolvedValue(makeDbUser());
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({ email: 'test@example.com', password: 'password123' });
        expect(res.status).toBe(409);
        expect(res.body).toHaveProperty('message');
    });
    test('отсутствует email → 400', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({ password: 'password123' });
        expect(res.status).toBe(400);
    });
    test('слишком короткий пароль → 400', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({ email: 'test@example.com', password: '12' });
        expect(res.status).toBe(400);
    });
    test('невалидный email → 400', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({ email: 'not-an-email', password: 'password123' });
        expect(res.status).toBe(400);
    });
    test('регистрация с именем → имя сохраняется в ответе', async () => {
        mockQueries.findUserByEmail.mockResolvedValue(null);
        mockQueries.createUser.mockResolvedValue(makeDbUser({ name: 'Иван Иванов' }));
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({ email: 'test@example.com', password: 'password123', name: 'Иван Иванов' });
        expect(res.status).toBe(201);
        expect(res.body.data.user.name).toBe('Иван Иванов');
    });
});
// ═══════════════════════════════════════════════════
// POST /api/auth/login
// ═══════════════════════════════════════════════════
describe('POST /api/auth/login', () => {
    let hashedPassword;
    beforeAll(async () => {
        hashedPassword = await bcrypt_1.default.hash('correctPassword', 10);
    });
    test('успешный вход → 200 + token', async () => {
        mockQueries.findUserByEmailWithPassword.mockResolvedValue({
            ...makeDbUser(),
            password_hash: hashedPassword,
        });
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({ email: 'test@example.com', password: 'correctPassword' });
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveProperty('token');
        expect(typeof res.body.data.token).toBe('string');
    });
    test('неверный пароль → 401', async () => {
        mockQueries.findUserByEmailWithPassword.mockResolvedValue({
            ...makeDbUser(),
            password_hash: hashedPassword,
        });
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({ email: 'test@example.com', password: 'wrongPassword' });
        expect(res.status).toBe(401);
    });
    test('несуществующий email → 401', async () => {
        mockQueries.findUserByEmailWithPassword.mockResolvedValue(null);
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({ email: 'nobody@example.com', password: 'anyPassword' });
        expect(res.status).toBe(401);
    });
    test('отсутствует email → 400', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({ password: 'correctPassword' });
        expect(res.status).toBe(400);
    });
    test('пустое тело → 400', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({});
        expect(res.status).toBe(400);
    });
    test('ответ не содержит password_hash', async () => {
        mockQueries.findUserByEmailWithPassword.mockResolvedValue({
            ...makeDbUser(),
            password_hash: hashedPassword,
        });
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({ email: 'test@example.com', password: 'correctPassword' });
        expect(res.body.data.user).not.toHaveProperty('password_hash');
    });
});
// ═══════════════════════════════════════════════════
// GET /api/auth/me
// ═══════════════════════════════════════════════════
describe('GET /api/auth/me', () => {
    let validToken;
    beforeAll(async () => {
        // Получаем токен через логин
        const hashedPassword = await bcrypt_1.default.hash('password123', 10);
        mockQueries.findUserByEmailWithPassword.mockResolvedValue({
            ...makeDbUser(),
            password_hash: hashedPassword,
        });
        const loginRes = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({ email: 'test@example.com', password: 'password123' });
        validToken = loginRes.body.data?.token;
    });
    test('с токеном → 200 + данные пользователя', async () => {
        mockQueries.findUserById.mockResolvedValue(makeDbUser());
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${validToken}`);
        expect(res.status).toBe(200);
        expect(res.body.data).toMatchObject({ email: 'test@example.com' });
    });
    test('без токена → 401', async () => {
        const res = await (0, supertest_1.default)(app_1.default).get('/api/auth/me');
        expect(res.status).toBe(401);
    });
    test('с поддельным токеном → 401', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/auth/me')
            .set('Authorization', 'Bearer invalidtoken.fake.signature');
        expect(res.status).toBe(401);
    });
});
//# sourceMappingURL=auth.test.js.map