// src/pages/Profile.tsx
import React, { useState } from 'react';
import api from '../services/api.service';
import { useAuthStore } from '../store/auth.store';

const Profile: React.FC = () => {
  const { user, setAuth, token } = useAuthStore();

  const [name, setName]               = useState(user?.name || '');
  const [email, setEmail]             = useState(user?.email || '');
  const [currentPwd, setCurrentPwd]   = useState('');
  const [newPwd, setNewPwd]           = useState('');
  const [confirmPwd, setConfirmPwd]   = useState('');

  const [saving, setSaving]   = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError]     = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    if (newPwd && newPwd !== confirmPwd) {
      setError('Новый пароль и подтверждение не совпадают');
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, string> = {};
      if (name !== user?.name)   body.name = name;
      if (email !== user?.email) body.email = email;
      if (newPwd) {
        body.currentPassword = currentPwd;
        body.newPassword     = newPwd;
      }

      if (Object.keys(body).length === 0) {
        setError('Нет изменений для сохранения');
        return;
      }

      const res = await api.patch<{ data: typeof user }>('/auth/profile', body);
      const updated = res.data.data;

      // Обновляем стор — email/имя могли измениться
      if (updated && token) {
        setAuth(updated as any, token);
      }
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setSuccess('Профиль успешно обновлён');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка при сохранении');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <div className="card">
        <h2 className="card-title">Профиль пользователя</h2>

        {/* Аватар-заглушка */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'linear-gradient(135deg, #89b4fa, #cba6f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontWeight: 700, color: '#1e1e2e', flexShrink: 0,
          }}>
            {(user?.name || user?.email || '?')[0].toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{user?.name || '—'}</div>
            <div style={{ color: '#a6adc8', fontSize: 13 }}>{user?.email}</div>
            <div style={{ marginTop: 4 }}>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: '2px 8px',
                borderRadius: 99, background: user?.role === 'admin' ? 'rgba(203,166,247,.2)' : 'rgba(137,180,250,.2)',
                color: user?.role === 'admin' ? '#cba6f7' : '#89b4fa',
              }}>
                {user?.role === 'admin' ? 'Администратор' : 'Пользователь'}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Основные данные */}
          <div style={{ borderBottom: '1px solid #313244', paddingBottom: 14, marginBottom: 4 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#a6adc8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
              Основная информация
            </div>
            <div className="form-group">
              <label>Имя</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Введите имя"
              />
            </div>
            <div className="form-group" style={{ marginTop: 10 }}>
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="email@example.com"
                required
              />
            </div>
          </div>

          {/* Смена пароля */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#a6adc8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
              Смена пароля <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(оставьте пустым, если не меняете)</span>
            </div>
            <div className="form-group">
              <label>Текущий пароль</label>
              <input
                type="password"
                value={currentPwd}
                onChange={e => setCurrentPwd(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
              <div className="form-group">
                <label>Новый пароль</label>
                <input
                  type="password"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                  placeholder="Минимум 6 символов"
                  autoComplete="new-password"
                />
              </div>
              <div className="form-group">
                <label>Подтверждение</label>
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  placeholder="Повторите пароль"
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>

          {error   && <div className="form-error">{error}</div>}
          {success && <div className="form-success">{success}</div>}

          <button type="submit" className="btn-primary" disabled={saving} style={{ alignSelf: 'flex-start' }}>
            {saving ? 'Сохранение...' : 'Сохранить изменения'}
          </button>
        </form>
      </div>

      {/* Дополнительная информация */}
      <div className="card">
        <h2 className="card-title">Информация об аккаунте</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <tbody>
            {[
              ['ID пользователя', `#${user?.id}`],
              ['Роль', user?.role === 'admin' ? 'Администратор' : 'Пользователь'],
              ['Дата регистрации', user?.created_at ? new Date(user.created_at).toLocaleDateString('ru-RU') : '—'],
            ].map(([label, value]) => (
              <tr key={label} style={{ borderBottom: '1px solid #313244' }}>
                <td style={{ padding: '10px 0', color: '#a6adc8', width: '50%' }}>{label}</td>
                <td style={{ padding: '10px 0', fontWeight: 500 }}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Profile;
