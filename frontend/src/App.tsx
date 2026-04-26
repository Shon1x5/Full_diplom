// src/App.tsx
import React, { useEffect, Component, ReactNode, useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Dictionaries from './pages/Dictionaries';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Tasks from './pages/Tasks';
import Admin from './pages/Admin';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import { useAuthStore } from './store/auth.store';
import socketService from './services/socket.service';
import './App.css';

// ─── Toast-система ────────────────────────────────────────────────────────────
interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

let _addToast: ((t: Omit<Toast, 'id'>) => void) | null = null;

export function showToast(type: Toast['type'], message: string) {
  _addToast?.({ type, message });
}

const ToastManager: React.FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  let nextId = React.useRef(0);

  const add = useCallback((t: Omit<Toast, 'id'>) => {
    const id = ++nextId.current;
    setToasts(prev => [...prev, { ...t, id }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 4000);
  }, []);

  useEffect(() => { _addToast = add; return () => { _addToast = null; }; }, [add]);

  // Глобальная подписка на события парсинга
  const { isAuthenticated } = useAuthStore();
  useEffect(() => {
    if (!isAuthenticated) return;
    const s = socketService.connect();
    const onComplete = (d: any) => {
      add({ type: 'success', message: `Парсинг завершён — ${d.totalReviews} отзывов` });
    };
    const onError = (d: any) => {
      add({ type: 'error', message: `Ошибка парсинга: ${d.error}` });
    };
    s.on('parsing:completed', onComplete);
    s.on('parsing:error',     onError);
    return () => {
      s.off('parsing:completed', onComplete);
      s.off('parsing:error',     onError);
    };
  }, [isAuthenticated, add]);

  if (toasts.length === 0) return null;

  const colors: Record<Toast['type'], string> = {
    success: '#a6e3a1',
    error:   '#f38ba8',
    info:    '#89b4fa',
  };

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          background: '#181825',
          border: `1px solid ${colors[t.type]}`,
          color: colors[t.type],
          borderRadius: 8,
          padding: '12px 18px',
          fontSize: 14,
          fontWeight: 500,
          boxShadow: '0 4px 16px rgba(0,0,0,.4)',
          maxWidth: 340,
          animation: 'toastIn .2s ease',
        }}>
          {t.type === 'success' ? '✓ ' : t.type === 'error' ? '✕ ' : 'ℹ '}
          {t.message}
        </div>
      ))}
    </div>
  );
};

// ─── Error Boundary ───────────────────────────────────────────────────────────
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      const err = this.state.error as Error;
      return (
        <div style={{ padding: 40, fontFamily: 'monospace', background: '#1e1e2e', color: '#f38ba8', minHeight: '100vh' }}>
          <h2>Ошибка рендера:</h2>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{err.message}{'\n\n'}{err.stack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Приватный маршрут ────────────────────────────────────────────────────────
const PrivateRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

// ─── Навигационная панель ─────────────────────────────────────────────────────
const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  if (!isAuthenticated) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">📊 Sentiment Analysis</div>
      <div className="navbar-links">
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Дашборд
        </NavLink>
        <NavLink to="/products" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Продукты
        </NavLink>
        <NavLink to="/tasks" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Задачи
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Профиль
        </NavLink>
        {user?.role === 'admin' && (
          <NavLink to="/dictionaries" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Словари
          </NavLink>
        )}
        {user?.role === 'admin' && (
          <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Админ
          </NavLink>
        )}
      </div>
      <div className="navbar-user">
        <span className="user-name">{user?.name || user?.email}</span>
        {user?.role === 'admin' && <span className="badge-admin">admin</span>}
        <button className="btn-logout" onClick={handleLogout}>Выйти</button>
      </div>
    </nav>
  );
};

// ─── Корневой компонент ───────────────────────────────────────────────────────
const App: React.FC = () => {
  const initFromStorage = useAuthStore(s => s.initFromStorage);

  useEffect(() => { initFromStorage(); }, [initFromStorage]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="app-root">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={
                <PrivateRoute><Dashboard /></PrivateRoute>
              } />
              <Route path="/products" element={
                <PrivateRoute><Products /></PrivateRoute>
              } />
              <Route path="/products/:id" element={
                <PrivateRoute><ProductDetail /></PrivateRoute>
              } />
              <Route path="/tasks" element={
                <PrivateRoute><Tasks /></PrivateRoute>
              } />
              <Route path="/profile" element={
                <PrivateRoute><Profile /></PrivateRoute>
              } />
              <Route path="/admin" element={
                <PrivateRoute adminOnly><Admin /></PrivateRoute>
              } />
              <Route path="/dictionaries" element={
                <PrivateRoute adminOnly><Dictionaries /></PrivateRoute>
              } />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <ToastManager />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
