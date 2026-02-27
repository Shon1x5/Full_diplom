"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabase = void 0;
const database_1 = require("../config/database");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const initDatabase = async () => {
    try {
        const schemaPath = path_1.default.join(__dirname, 'schema.sql');
        const schema = fs_1.default.readFileSync(schemaPath, 'utf8');
        await database_1.pool.query(schema);
        console.log('✅ Database schema initialized');
        // Создаем тестового админа, если нет пользователей
        const { rows } = await database_1.pool.query('SELECT COUNT(*) FROM users');
        if (parseInt(rows[0].count) === 0) {
            const bcrypt = require('bcrypt');
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await database_1.pool.query('INSERT INTO users (email, password, role) VALUES ($1, $2, $3)', ['admin@example.com', hashedPassword, 'admin']);
            console.log('✅ Default admin created: admin@example.com / admin123');
        }
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Database initialization error:', error);
        process.exit(1);
    }
};
exports.initDatabase = initDatabase;
(0, exports.initDatabase)();
//# sourceMappingURL=init.js.map