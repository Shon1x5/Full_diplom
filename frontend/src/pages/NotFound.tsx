import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="not-found">
      <div className="not-found-code">404</div>
      <div className="not-found-title">Страница не найдена</div>
      <div className="not-found-sub">Запрошенная страница не существует.</div>
      <button className="btn-primary" style={{ marginTop: 8 }} onClick={() => navigate('/dashboard')}>
        На дашборд
      </button>
    </div>
  );
};

export default NotFound;
