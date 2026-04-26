import app from './app';
import http from 'http';
import { initSocket } from './sockets';
import { connectRedis } from './config/redis';
import { DictionaryService } from './services/dictionaryService';

const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Инициализация Socket.IO
initSocket(server);

// Базовый маршрут для проверки
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const start = async () => {
  // Подключаем Redis
  await connectRedis();

  // Загружаем словари из БД в Redis (нужно для анализа тональности)
  const dictService = new DictionaryService();
  await dictService.loadToRedis();

  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

start().catch(err => {
  console.error('❌ Startup error:', err);
  process.exit(1);
});
