import React, { useEffect, useState } from 'react';
import './App.css';

function App() {
  const [health, setHealth] = useState<{ status: string; message: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:3001/api/health')
      .then(res => res.json())
      .then(data => {
        setHealth(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>📊 Sentiment Analysis System</h1>
        <p>Система анализа тональности пользовательских отзывов</p>
        
        {loading ? (
          <p>Проверка соединения с сервером...</p>
        ) : health ? (
          <div className="health-status">
            <p>✅ Статус бэкенда: {health.status}</p>
            <p>📝 Сообщение: {health.message}</p>
          </div>
        ) : (
          <p className="error">❌ Не удалось подключиться к бэкенду</p>
        )}
      </header>
    </div>
  );
}

export default App;