// src/pages/Admin.tsx
import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.service';

// ─── Типы ────────────────────────────────────────────────────────────────────

interface AdminStats {
  totalUsers: number;
  totalReviews: number;
  totalProducts: number;
  positive: number;
  negative: number;
  neutral: number;
}

interface User {
  id: number;
  email: string;
  name?: string;
  role: 'user' | 'admin';
  created_at: string;
}

interface Task {
  id: string;
  user_id: number;
  user_email?: string;
  marketplace: string;
  product_url: string;
  status: string;
  progress: number;
  parsed_reviews: number;
  total_reviews: number;
  created_at: string;
}

interface AdminProduct {
  id: number;
  name: string;
  brand?: string;
  marketplace: string;
  url: string;
  user_id?: number;
  user_email?: string;
  reviews_count: number;
  created_at: string;
}

type DictType = 'positive' | 'negative' | 'intensifier' | 'negation';

interface DictWord {
  word: string;
  weight: number;
}

interface DictStats {
  [key: string]: number | undefined;
}

// ─── Константы ───────────────────────────────────────────────────────────────

type Tab = 'stats' | 'users' | 'tasks' | 'dictionaries' | 'products';

const MARKETPLACE_LABELS: Record<string, string> = {
  wildberries:   'Wildberries',
  ozon:          'Ozon',
  yandex_market: 'Яндекс.Маркет'
};

const DICT_TYPE_LABELS: Record<DictType, string> = {
  positive:    '✅ Позитивные',
  negative:    '❌ Негативные',
  intensifier: '🔥 Усилители',
  negation:    '🚫 Отрицания'
};

const STATUS_LABELS: Record<string, string> = {
  pending:   'Ожидает',
  running:   'Выполняется',
  completed: 'Завершена',
  failed:    'Ошибка',
  cancelled: 'Отменена'
};

// ─── Компонент ────────────────────────────────────────────────────────────────

const Admin: React.FC = () => {
  const [tab, setTab] = useState<Tab>('stats');

  // Stats
  const [stats, setStats] = useState<AdminStats | null>(null);

  // Users
  const [users, setUsers] = useState<User[]>([]);
  const [deletingId, setDeletingId]     = useState<number | null>(null);
  const [changingRoleId, setChangingRoleId] = useState<number | null>(null);

  // Tasks
  const [tasks, setTasks] = useState<Task[]>([]);
  const [cancellingTaskId, setCancellingTaskId] = useState<string | null>(null);

  // Products
  const [products, setProducts] = useState<AdminProduct[]>([]);

  // Dictionaries
  const [dictType, setDictType]     = useState<DictType>('positive');
  const [dictWords, setDictWords]   = useState<DictWord[]>([]);
  const [dictStats, setDictStats]   = useState<DictStats>({});
  const [newWord, setNewWord]       = useState('');
  const [newWeight, setNewWeight]   = useState('1');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError]     = useState('');
  const [dictLoading, setDictLoading] = useState(false);

  // Global
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  // ── Загрузчики ──────────────────────────────────────────────────────────────

  const loadStats = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const r = await api.get<{ data: AdminStats }>('/admin/stats');
      setStats(r.data.data);
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка'); }
    finally { setLoading(false); }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const r = await api.get<{ data: User[] }>('/admin/users');
      setUsers(r.data.data);
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка'); }
    finally { setLoading(false); }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const r = await api.get<{ data: Task[] }>('/admin/tasks');
      setTasks(r.data.data);
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка'); }
    finally { setLoading(false); }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const r = await api.get<{ data: AdminProduct[] }>('/admin/products');
      setProducts(r.data.data);
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка'); }
    finally { setLoading(false); }
  }, []);

  const loadDictWords = useCallback(async (type: DictType) => {
    setDictLoading(true);
    try {
      const r = await api.get<{ data: { words: DictWord[] } }>(`/dictionaries/${type}`);
      setDictWords(r.data.data.words);
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка загрузки словаря'); }
    finally { setDictLoading(false); }
  }, []);

  const loadDictStats = useCallback(async () => {
    try {
      const r = await api.get<{ data: DictStats }>('/dictionaries/stats');
      setDictStats(r.data.data);
    } catch {}
  }, []);

  // ── Реакция на смену вкладки ─────────────────────────────────────────────

  useEffect(() => {
    if (tab === 'stats')        loadStats();
    else if (tab === 'users')   loadUsers();
    else if (tab === 'tasks')   loadTasks();
    else if (tab === 'products') loadProducts();
    else if (tab === 'dictionaries') {
      loadDictStats();
      loadDictWords(dictType);
    }
  }, [tab, loadStats, loadUsers, loadTasks, loadProducts, loadDictStats, loadDictWords, dictType]);

  // ── Действия с пользователями ────────────────────────────────────────────

  const handleDeleteUser = async (userId: number, email: string) => {
    if (!window.confirm(`Удалить пользователя ${email}?`)) return;
    setDeletingId(userId);
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers(prev => prev.filter(u => u.id !== userId));
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка удаления'); }
    finally { setDeletingId(null); }
  };

  const handleChangeRole = async (user: User) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    const action  = newRole === 'admin' ? 'назначить администратором' : 'снять права администратора';
    if (!window.confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} у пользователя ${user.email}?`)) return;
    setChangingRoleId(user.id);
    try {
      await api.patch(`/admin/users/${user.id}/role`, { role: newRole });
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: newRole } : u));
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка смены роли'); }
    finally { setChangingRoleId(null); }
  };

  // ── Действия с задачами ──────────────────────────────────────────────────

  const handleCancelTask = async (taskId: string) => {
    if (!window.confirm('Отменить задачу?')) return;
    setCancellingTaskId(taskId);
    try {
      await api.delete(`/admin/tasks/${taskId}`);
      setTasks(prev => prev.map(t =>
        t.id === taskId ? { ...t, status: 'cancelled' } : t
      ).filter(t => t.status !== 'cancelled' || t.id !== taskId));
      await loadTasks();
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка'); }
    finally { setCancellingTaskId(null); }
  };

  // ── Действия со словарями ────────────────────────────────────────────────

  const handleDictTypeChange = (type: DictType) => {
    setDictType(type);
    loadDictWords(type);
    setAddError('');
  };

  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    setAddLoading(true); setAddError('');
    try {
      await api.post('/dictionaries', {
        type: dictType,
        word: newWord.trim(),
        weight: parseFloat(newWeight) || 1.0
      });
      setNewWord(''); setNewWeight('1');
      await Promise.all([loadDictWords(dictType), loadDictStats()]);
    } catch (e: any) { setAddError(e.response?.data?.message || 'Ошибка добавления'); }
    finally { setAddLoading(false); }
  };

  const handleDeleteWord = async (word: string) => {
    if (!window.confirm(`Удалить слово "${word}" из словаря?`)) return;
    try {
      await api.delete(`/dictionaries/${dictType}/${encodeURIComponent(word)}`);
      await Promise.all([loadDictWords(dictType), loadDictStats()]);
    } catch (e: any) { setError(e.response?.data?.message || 'Ошибка удаления'); }
  };

  // ── Рендер ────────────────────────────────────────────────────────────────

  const TABS: [Tab, string][] = [
    ['stats',        'Статистика'],
    ['users',        'Пользователи'],
    ['tasks',        'Задачи'],
    ['products',     'Продукты'],
    ['dictionaries', 'Словари'],
  ];

  return (
    <div className="admin-page">
      <div className="page-header">
        <h1 className="page-title">Панель администратора</h1>
        <span className="badge-admin" style={{ fontSize: 13 }}>admin</span>
      </div>

      {/* Вкладки */}
      <div className="tab-bar">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`tab-btn ${tab === key ? 'active' : ''}`}
            onClick={() => { setTab(key); setError(''); }}
          >
            {label}
          </button>
        ))}
      </div>

      {error   && <div className="form-error">{error}</div>}
      {loading && <div className="loading">Загрузка...</div>}

      {/* ── Статистика ─────────────────────────────────────────────────────── */}
      {tab === 'stats' && !loading && stats && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-label">Пользователей</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalProducts}</div>
            <div className="stat-label">Продуктов</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalReviews}</div>
            <div className="stat-label">Отзывов</div>
          </div>
          <div className="stat-card positive">
            <div className="stat-value">{stats.positive}</div>
            <div className="stat-label">Позитивных</div>
          </div>
          <div className="stat-card negative">
            <div className="stat-value">{stats.negative}</div>
            <div className="stat-label">Негативных</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.neutral}</div>
            <div className="stat-label">Нейтральных</div>
          </div>
        </div>
      )}

      {/* ── Пользователи ───────────────────────────────────────────────────── */}
      {tab === 'users' && !loading && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="tasks-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Имя</th>
                <th>Роль</th>
                <th>Зарегистрирован</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="no-data" style={{ textAlign: 'center', padding: 30 }}>
                    Нет пользователей
                  </td>
                </tr>
              ) : users.map(user => (
                <tr key={user.id}>
                  <td style={{ color: 'var(--text-sub)', fontSize: 12 }}>{user.id}</td>
                  <td style={{ fontWeight: 600 }}>{user.email}</td>
                  <td>{user.name || '—'}</td>
                  <td>
                    <span
                      className={user.role === 'admin' ? 'badge-admin' : ''}
                      style={user.role !== 'admin' ? { color: 'var(--text-sub)' } : {}}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    {new Date(user.created_at).toLocaleDateString('ru-RU')}
                  </td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className={user.role === 'admin' ? 'btn-warning-sm' : 'btn-success-sm'}
                      disabled={changingRoleId === user.id}
                      onClick={() => handleChangeRole(user)}
                      title={user.role === 'admin' ? 'Снять права администратора' : 'Назначить администратором'}
                    >
                      {changingRoleId === user.id
                        ? '...'
                        : user.role === 'admin' ? 'Снять admin' : 'Назначить admin'}
                    </button>
                    <button
                      className="btn-danger-sm"
                      disabled={deletingId === user.id || user.role === 'admin'}
                      onClick={() => handleDeleteUser(user.id, user.email)}
                      title={user.role === 'admin' ? 'Нельзя удалить администратора' : 'Удалить пользователя'}
                    >
                      {deletingId === user.id ? '...' : 'Удалить'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Задачи ─────────────────────────────────────────────────────────── */}
      {tab === 'tasks' && !loading && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="tasks-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Пользователь</th>
                <th>Маркетплейс</th>
                <th>Статус</th>
                <th>Прогресс</th>
                <th>Отзывы</th>
                <th>Создана</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-sub)' }}>
                    Нет задач
                  </td>
                </tr>
              ) : tasks.map(task => (
                <tr key={task.id}>
                  <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>{task.id.slice(0, 8)}…</td>
                  <td style={{ fontSize: 12 }}>{task.user_email || task.user_id}</td>
                  <td>{MARKETPLACE_LABELS[task.marketplace] ?? task.marketplace}</td>
                  <td>
                    <span style={{
                      color: task.status === 'completed' ? 'var(--color-positive)'
                           : task.status === 'failed' || task.status === 'cancelled' ? 'var(--color-negative)'
                           : task.status === 'running' ? 'var(--color-accent)'
                           : 'var(--text-sub)'
                    }}>
                      {STATUS_LABELS[task.status] ?? task.status}
                    </span>
                  </td>
                  <td>
                    <div className="task-progress-mini">
                      <div className="progress-bar-wrap" style={{ height: 6, width: 80 }}>
                        <div className="progress-bar" style={{ width: `${task.progress}%` }} />
                      </div>
                      <span className="task-progress-pct">{task.progress}%</span>
                    </div>
                  </td>
                  <td>{task.parsed_reviews} / {task.total_reviews}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    {new Date(task.created_at).toLocaleString('ru-RU', {
                      day: '2-digit', month: '2-digit',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </td>
                  <td>
                    <button
                      className="btn-danger-sm"
                      disabled={cancellingTaskId === task.id}
                      onClick={() => handleCancelTask(task.id)}
                    >
                      {cancellingTaskId === task.id ? '...' : 'Удалить'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Продукты ───────────────────────────────────────────────────────── */}
      {tab === 'products' && !loading && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="tasks-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Название</th>
                <th>Маркетплейс</th>
                <th>Пользователь</th>
                <th>Отзывов</th>
                <th>Добавлен</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-sub)' }}>
                    Нет продуктов
                  </td>
                </tr>
              ) : products.map(p => (
                <tr key={p.id}>
                  <td style={{ color: 'var(--text-sub)', fontSize: 12 }}>{p.id}</td>
                  <td style={{ fontWeight: 600, maxWidth: 240 }}>
                    <a href={p.url} target="_blank" rel="noreferrer" style={{ color: 'var(--color-accent)' }}>
                      {p.name || '—'}
                    </a>
                  </td>
                  <td>{MARKETPLACE_LABELS[p.marketplace] ?? p.marketplace}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{p.user_email || p.user_id || '—'}</td>
                  <td>{p.reviews_count}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    {new Date(p.created_at).toLocaleDateString('ru-RU')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Словари ────────────────────────────────────────────────────────── */}
      {tab === 'dictionaries' && (
        <div className="card">
          {/* Статистика по словарям */}
          <div className="stat-grid" style={{ marginBottom: 16 }}>
            {(Object.keys(DICT_TYPE_LABELS) as DictType[]).map(type => (
              <div
                key={type}
                className={`stat-card clickable ${dictType === type ? 'selected' : ''}`}
                onClick={() => handleDictTypeChange(type)}
                style={{ cursor: 'pointer' }}
              >
                <div className="stat-value">{dictStats[type] ?? 0}</div>
                <div className="stat-label">{DICT_TYPE_LABELS[type]}</div>
              </div>
            ))}
          </div>

          {/* Переключатель типа */}
          <div className="tab-bar">
            {(Object.keys(DICT_TYPE_LABELS) as DictType[]).map(type => (
              <button
                key={type}
                className={`tab-btn ${dictType === type ? 'active' : ''}`}
                onClick={() => handleDictTypeChange(type)}
              >
                {DICT_TYPE_LABELS[type]}
              </button>
            ))}
          </div>

          {/* Форма добавления слова */}
          <form onSubmit={handleAddWord} className="add-word-form" style={{ marginTop: 12 }}>
            <input
              type="text"
              placeholder="Новое слово"
              value={newWord}
              onChange={e => setNewWord(e.target.value)}
              required
            />
            <input
              type="number"
              placeholder="Вес (1.0)"
              value={newWeight}
              onChange={e => setNewWeight(e.target.value)}
              step="0.1"
              min="0"
              max="10"
              style={{ width: 90 }}
            />
            <button type="submit" className="btn-primary" disabled={addLoading}>
              {addLoading ? '...' : 'Добавить'}
            </button>
          </form>
          {addError && <div className="form-error">{addError}</div>}

          {/* Таблица слов */}
          {dictLoading ? (
            <div className="loading">Загрузка...</div>
          ) : (
            <table className="dict-table" style={{ marginTop: 12 }}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Слово</th>
                  <th>Вес</th>
                  <th>Действие</th>
                </tr>
              </thead>
              <tbody>
                {dictWords.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="no-data">Словарь пуст</td>
                  </tr>
                ) : dictWords.map((w, i) => (
                  <tr key={w.word}>
                    <td>{i + 1}</td>
                    <td>{w.word}</td>
                    <td>
                      <span className={`badge ${w.weight >= 1.5 ? 'badge-high' : w.weight <= 0.5 ? 'badge-low' : ''}`}>
                        {w.weight}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-danger-sm"
                        onClick={() => handleDeleteWord(w.word)}
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="table-footer">
            Слов в словаре: <strong>{dictWords.length}</strong>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
