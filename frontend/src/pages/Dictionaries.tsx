// src/pages/Dictionaries.tsx
import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.service';
import { useAuthStore } from '../store/auth.store';

type DictType = 'positive' | 'negative' | 'intensifier' | 'negation';

interface DictWord {
  id?: number;
  word: string;
  weight: number;
  type?: DictType;
  created_at?: string;
}

interface DictStats {
  positive?: number;
  negative?: number;
  intensifier?: number;
  negation?: number;
  [key: string]: number | undefined;
}

const TYPE_LABELS: Record<DictType, string> = {
  positive:    '✅ Позитивные',
  negative:    '❌ Негативные',
  intensifier: '🔥 Усилители',
  negation:    '🚫 Отрицания'
};

const Dictionaries: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const isAdmin = user?.role === 'admin';

  const [activeType, setActiveType] = useState<DictType>('positive');
  const [words, setWords] = useState<DictWord[]>([]);
  const [stats, setStats] = useState<DictStats>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Форма добавления
  const [newWord, setNewWord] = useState('');
  const [newWeight, setNewWeight] = useState('1');
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // ── Загрузка ──────────────────────────────────────────────────────────────
  const loadWords = useCallback(async (type: DictType) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: { words: DictWord[] } }>(`/dictionaries/${type}`);
      setWords(res.data.data.words);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get<{ data: DictStats }>('/dictionaries/stats');
      setStats(res.data.data);
    } catch {}
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadWords(activeType);
  }, [activeType, loadWords]);

  // ── Добавление слова ──────────────────────────────────────────────────────
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    if (!newWord.trim()) return;
    setAddLoading(true);
    try {
      await api.post('/dictionaries', {
        type: activeType,
        word: newWord.trim(),
        weight: parseFloat(newWeight) || 1.0
      });
      setNewWord('');
      setNewWeight('1');
      await Promise.all([loadWords(activeType), loadStats()]);
    } catch (e: any) {
      setAddError(e.response?.data?.message || 'Ошибка добавления');
    } finally {
      setAddLoading(false);
    }
  };

  // ── Удаление слова ────────────────────────────────────────────────────────
  const handleDelete = async (word: string) => {
    if (!window.confirm(`Удалить слово "${word}"?`)) return;
    try {
      await api.delete(`/dictionaries/${activeType}/${encodeURIComponent(word)}`);
      await Promise.all([loadWords(activeType), loadStats()]);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Ошибка удаления');
    }
  };

  return (
    <div className="dictionaries">
      <h1 className="page-title">Управление словарями</h1>

      {/* ── Статистика ─────────────────────────────────────────────────────── */}
      <div className="stat-grid">
        {(Object.keys(TYPE_LABELS) as DictType[]).map(type => (
          <div
            key={type}
            className={`stat-card clickable stat-dict-${type} ${activeType === type ? 'selected' : ''}`}
            onClick={() => setActiveType(type)}
          >
            <div className="stat-value">{stats[type] ?? 0}</div>
            <div className="stat-label">{TYPE_LABELS[type]}</div>
          </div>
        ))}
      </div>

      {/* ── Выбор типа ─────────────────────────────────────────────────────── */}
      <div className="card">
        <div className="tab-bar">
          {(Object.keys(TYPE_LABELS) as DictType[]).map(type => (
            <button
              key={type}
              className={`tab-btn ${activeType === type ? 'active' : ''}`}
              onClick={() => setActiveType(type)}
            >
              {TYPE_LABELS[type]}
            </button>
          ))}
        </div>

        {/* ── Форма добавления (только admin) ─────────────────────────────── */}
        {isAdmin && (
          <form onSubmit={handleAdd} className="add-word-form">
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
        )}
        {addError && <div className="form-error">{addError}</div>}

        {/* ── Таблица слов ────────────────────────────────────────────────── */}
        {error && <div className="form-error">{error}</div>}
        {loading ? (
          <div className="loading">Загрузка...</div>
        ) : (
          <table className="dict-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Слово</th>
                <th>Вес</th>
                {isAdmin && <th>Действие</th>}
              </tr>
            </thead>
            <tbody>
              {words.length === 0 ? (
                <tr><td colSpan={isAdmin ? 4 : 3} className="no-data">Словарь пуст</td></tr>
              ) : words.map((w, i) => (
                <tr key={w.word}>
                  <td>{i + 1}</td>
                  <td>{w.word}</td>
                  <td>
                    <span className={`badge ${w.weight >= 1.5 ? 'badge-high' : w.weight <= 0.5 ? 'badge-low' : ''}`}>
                      {w.weight}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <button
                        className="btn-danger-sm"
                        onClick={() => handleDelete(w.word)}
                      >
                        Удалить
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="table-footer">
          Слов в словаре: <strong>{words.length}</strong>
        </div>
      </div>
    </div>
  );
};

export default Dictionaries;
