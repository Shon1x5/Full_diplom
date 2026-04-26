import { pool } from '../config/database';
import fs from 'fs';
import path from 'path';

export const initDatabase = async () => {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    await pool.query(schema);
    console.log('✅ Database schema initialized');

    // Создаём тестового админа, если нет пользователей
    const { rows } = await pool.query('SELECT COUNT(*) FROM users');
    if (parseInt(rows[0].count) === 0) {
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await pool.query(
        'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
        ['admin@example.com', hashedPassword, 'Admin', 'admin']
      );
      console.log('✅ Default admin created: admin@example.com / admin123');
    }

    // Загружаем словари из JSON-файлов в БД (ON CONFLICT DO NOTHING — идемпотентно)
    await loadDictionariesFromJson();

    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    process.exit(1);
  }
};

async function loadDictionariesFromJson() {
  const dictDir = path.join(__dirname, '..', 'dictionaries');

  // positive.json и negative.json — массив строк
  for (const type of ['positive', 'negative'] as const) {
    const filePath = path.join(dictDir, `${type}.json`);
    if (!fs.existsSync(filePath)) { console.warn(`⚠️  ${filePath} not found`); continue; }

    const words: string[] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const word of words) {
      await pool.query(
        `INSERT INTO dictionaries (type, word, weight)
         VALUES ($1, $2, 1.0)
         ON CONFLICT (type, word) DO NOTHING`,
        [type, word.toLowerCase().trim()]
      );
    }
    console.log(`✅ Loaded ${words.length} words into '${type}' dictionary`);
  }

  // intensifiers.json — объект {word: weight}
  {
    const filePath = path.join(dictDir, 'intensifiers.json');
    if (fs.existsSync(filePath)) {
      const entries: Record<string, number> = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      for (const [word, weight] of Object.entries(entries)) {
        await pool.query(
          `INSERT INTO dictionaries (type, word, weight)
           VALUES ($1, $2, $3)
           ON CONFLICT (type, word) DO NOTHING`,
          ['intensifier', word.toLowerCase().trim(), weight]
        );
      }
      console.log(`✅ Loaded ${Object.keys(entries).length} words into 'intensifier' dictionary`);
    } else {
      console.warn('⚠️  intensifiers.json not found');
    }
  }

  // negations.json — массив строк
  {
    const filePath = path.join(dictDir, 'negations.json');
    if (fs.existsSync(filePath)) {
      const words: string[] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      for (const word of words) {
        await pool.query(
          `INSERT INTO dictionaries (type, word, weight)
           VALUES ($1, $2, 1.0)
           ON CONFLICT (type, word) DO NOTHING`,
          ['negation', word.toLowerCase().trim()]
        );
      }
      console.log(`✅ Loaded ${words.length} words into 'negation' dictionary`);
    } else {
      console.warn('⚠️  negations.json not found');
    }
  }
}

initDatabase();
