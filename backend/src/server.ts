import app from './app';  // ✅ импортируем app из app.ts
import http from 'http';
import { initSocket } from './sockets';

const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Инициализация Socket.IO
initSocket(server);

// Базовый маршрут для проверки
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});