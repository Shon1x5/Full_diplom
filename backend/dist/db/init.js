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
        // Создаём тестового админа, если нет пользователей
        const { rows } = await database_1.pool.query('SELECT COUNT(*) FROM users');
        if (parseInt(rows[0].count) === 0) {
            const bcrypt = require('bcrypt');
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await database_1.pool.query('INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)', ['admin@example.com', hashedPassword, 'Admin', 'admin']);
            console.log('✅ Default admin created: admin@example.com / admin123');
        }
        // Загружаем словари из JSON-файлов в БД (ON CONFLICT DO NOTHING — идемпотентно)
        await loadDictionariesFromJson();
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Database initialization error:', error);
        process.exit(1);
    }
};
exports.initDatabase = initDatabase;
async function loadDictionariesFromJson() {
    const dictDir = path_1.default.join(__dirname, '..', 'dictionaries');
    // positive.json и negative.json — массив строк
    for (const type of ['positive', 'negative']) {
        const filePath = path_1.default.join(dictDir, `${type}.json`);
        if (!fs_1.default.existsSync(filePath)) {
            console.warn(`⚠️  ${filePath} not found`);
            continue;
        }
        const words = JSON.parse(fs_1.default.readFileSync(filePath, 'utf8'));
        for (const word of words) {
            await database_1.pool.query(`INSERT INTO dictionaries (type, word, weight)
         VALUES ($1, $2, 1.0)
         ON CONFLICT (type, word) DO NOTHING`, [type, word.toLowerCase().trim()]);
        }
        console.log(`✅ Loaded ${words.length} words into '${type}' dictionary`);
    }
    // intensifiers.json — объект {word: weight}
    {
        const filePath = path_1.default.join(dictDir, 'intensifiers.json');
        if (fs_1.default.existsSync(filePath)) {
            const entries = JSON.parse(fs_1.default.readFileSync(filePath, 'utf8'));
            for (const [word, weight] of Object.entries(entries)) {
                await database_1.pool.query(`INSERT INTO dictionaries (type, word, weight)
           VALUES ($1, $2, $3)
           ON CONFLICT (type, word) DO NOTHING`, ['intensifier', word.toLowerCase().trim(), weight]);
            }
            console.log(`✅ Loaded ${Object.keys(entries).length} words into 'intensifier' dictionary`);
        }
        else {
            console.warn('⚠️  intensifiers.json not found');
        }
    }
    // negations.json — массив строк
    {
        const filePath = path_1.default.join(dictDir, 'negations.json');
        if (fs_1.default.existsSync(filePath)) {
            const words = JSON.parse(fs_1.default.readFileSync(filePath, 'utf8'));
            for (const word of words) {
                await database_1.pool.query(`INSERT INTO dictionaries (type, word, weight)
           VALUES ($1, $2, 1.0)
           ON CONFLICT (type, word) DO NOTHING`, ['negation', word.toLowerCase().trim()]);
            }
            console.log(`✅ Loaded ${words.length} words into 'negation' dictionary`);
        }
        else {
            console.warn('⚠️  negations.json not found');
        }
    }
}
(0, exports.initDatabase)();
//# sourceMappingURL=init.js.map