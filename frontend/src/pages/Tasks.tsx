// src/pages/Tasks.tsx
import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.service';

interface ParsingTask {
  id: string;
  marketplace: string;
  product_url: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  parsed_reviews: number;
  total_reviews: number;
  error?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

const STATUS_LABEL: Record<string, string> = {
  pending:   '⏳ Ожидает',
  running:   '🔄 Выполняется',
  completed: '✅ Завершена',
  failed:    '❌ Ошибка',
  cancelled: '🚫 Отменена'
};

const STATUS_COLOR: Record<string, string> = {
  pending:   'var(--yellow)',
  running:   'var(--blue)',
  completed: 'var(--green)',
  failed:    'var(--red)',
  cancelled: 'var(--text-sub)'
};

const MARKETPLACE_LABELS: Record<string, string> = {
  wildberries:  'Wildberries',
  ozon:         'Ozon',
  yandex_market:'Яндекс.Маркет'
};

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<ParsingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: ParsingTask[] }>('/parsing/tasks');
      setTasks(res.data.data);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Ошибка загрузки задач');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCancel = async (taskId: string) => {
    if (!window.confirm('Отменить задачу?')) return;
    setCancellingId(taskId);
    try {
      await api.delete(`/parsing/tasks/${taskId}`);
      setTasks(prev =>
        prev.map(t => t.id === taskId ? { ...t, status: 'cancelled' } : t)
      );
    } catch (e: any) {
      setError(e.response?.data?.message || 'Ошибка отмены задачи');
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = filterStatus === 'all'
    ? tasks
    : tasks.filter(t => t.status === filterStatus);

  const formatDuration = (task: ParsingTask): string => {
    const start = new Date(task.created_at).getTime();
    const end = task.completed_at
      ? new Date(task.completed_at).getTime()
      : Date.now();
    const sec = Math.round((end - start) / 1000);
    if (sec < 60) return `${sec}с`;
    const min = Math.floor(sec / 60);
    return `${min}м ${sec % 60}с`;
  };

  if (loading) return <div className="loading">Загрузка задач...</div>;

  return (
    <div className="tasks-page">
      <div className="page-header">
        <h1 className="page-title">История задач</h1>
        <button className="btn-primary" onClick={loadTasks} style={{ marginLeft: 'auto' }}>
          ↻ Обновить
        </button>
      </div>

      {/* Фильтр по статусу */}
      <div className="tasks-filter">
        {['all', 'running', 'pending', 'completed', 'failed', 'cancelled'].map(s => (
          <button
            key={s}
            className={`filter-btn ${filterStatus === s ? 'active' : ''} ${s === 'all' ? 'filter-btn-all' : ''}`}
            onClick={() => setFilterStatus(s)}
          >
            {s === 'all' ? 'Все' : STATUS_LABEL[s]}
            {s !== 'all' && (
              <span className="filter-count">
                {tasks.filter(t => t.status === s).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && <div className="form-error">{error}</div>}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <div className="empty-text">
            {tasks.length === 0
              ? 'Нет задач. Запустите парсинг на дашборде.'
              : 'Нет задач с выбранным статусом.'}
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Маркетплейс</th>
                <th>URL товара</th>
                <th>Статус</th>
                <th>Прогресс</th>
                <th>Отзывы</th>
                <th>Создана</th>
                <th>Время</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(task => (
                <tr key={task.id}>
                  <td>
                    <span className="task-marketplace">
                      {MARKETPLACE_LABELS[task.marketplace] ?? task.marketplace}
                    </span>
                  </td>
                  <td>
                    <a
                      href={task.product_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="task-url"
                    >
                      {task.product_url.length > 45
                        ? task.product_url.slice(0, 45) + '…'
                        : task.product_url}
                    </a>
                  </td>
                  <td>
                    <span
                      className="task-status-badge"
                      style={{ color: STATUS_COLOR[task.status] }}
                    >
                      {STATUS_LABEL[task.status] ?? task.status}
                    </span>
                    {task.error && (
                      <div className="task-error-msg" title={task.error}>
                        {task.error.length > 40 ? task.error.slice(0, 40) + '…' : task.error}
                      </div>
                    )}
                  </td>
                  <td>
                    {task.status === 'running' || task.status === 'completed' ? (
                      <div className="task-progress-mini">
                        <div className="progress-bar-wrap" style={{ height: 6, width: 80 }}>
                          <div
                            className="progress-bar"
                            style={{ width: `${task.progress}%` }}
                          />
                        </div>
                        <span className="task-progress-pct">{task.progress}%</span>
                      </div>
                    ) : (
                      <span className="text-sub">—</span>
                    )}
                  </td>
                  <td>
                    {task.total_reviews > 0
                      ? `${task.parsed_reviews} / ${task.total_reviews}`
                      : task.parsed_reviews > 0
                        ? task.parsed_reviews
                        : '—'}
                  </td>
                  <td>
                    <span className="task-date">
                      {new Date(task.created_at).toLocaleString('ru-RU', {
                        day: '2-digit', month: '2-digit',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </span>
                  </td>
                  <td>{formatDuration(task)}</td>
                  <td>
                    {(task.status === 'running' || task.status === 'pending') && (
                      <button
                        className="btn-danger-sm"
                        disabled={cancellingId === task.id}
                        onClick={() => handleCancel(task.id)}
                      >
                        {cancellingId === task.id ? '...' : 'Отменить'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Tasks;
