// src/pages/Dashboard.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import api from '../services/api.service';
import socketService from '../services/socket.service';
import { useSocketStore } from '../store/socket.store';
import { generatePdfReport } from '../services/pdf.service';

ChartJS.register(
  ArcElement, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend
);

// ─── Мок-отзывы ──────────────────────────────────────────────────────────────
interface MockReview {
  author: string;
  rating: number;
  text: string;
  sentiment: 'positive' | 'negative' | 'neutral';
}

interface MarketplaceMock {
  label: string;
  color: string;
  positive: number;
  negative: number;
  neutral: number;
  reviews: MockReview[];
}

const MOCK_MARKETPLACES: Record<string, MarketplaceMock> = {
  ozon: {
    label: 'Ozon',
    color: '#005bff',
    positive: 21,
    negative: 8,
    neutral: 6,
    reviews: [
      { author: 'Анна В.',       rating: 5, text: 'Заказывала на Озоне впервые — очень приятно удивлена. Товар пришёл за день, упаковка идеальная. Качество не уступает брендовым.',      sentiment: 'positive' },
      { author: 'Кирилл М.',     rating: 4, text: 'Хорошая покупка. Пользуюсь уже пару недель — нареканий нет. Немного жаль что нет русской инструкции, но разобрался.',                  sentiment: 'positive' },
      { author: 'Виктор Н.',     rating: 2, text: 'Товар пришёл с дефектом. Написал в поддержку Озона — решили быстро, но неприятно. Продавцу минус за контроль качества.',              sentiment: 'negative' },
      { author: 'Белла П.',      rating: 5, text: 'Идеальная покупка! Цена-качество просто отличное соотношение. Доставка за день. Упаковка — как в магазине. Рекомендую!',              sentiment: 'positive' },
      { author: 'Марат Б.',      rating: 1, text: 'Катастрофа. Товар пришёл сломанным. Фото упаковки подтверждают — разбили при транспортировке. Возврат оформили, но осадок остался.',  sentiment: 'negative' },
      { author: 'Евгений К.',    rating: 3, text: 'Средний товар. Работает как надо, но ничего особенного. За такую цену можно найти что-то получше на Озоне.',                          sentiment: 'neutral'  },
      { author: 'Стефания Р.',   rating: 5, text: 'Великолепная покупка! Пользуюсь каждый день. Удобно, надёжно, выглядит дорого. Точно куплю ещё в подарок.',                          sentiment: 'positive' },
      { author: 'Всеволод Т.',   rating: 2, text: 'Так себе. Инструкция на китайском, русской нет. Разобраться сложно. Качество среднее для такой цены.',                               sentiment: 'negative' },
    ],
  },
  wildberries: {
    label: 'Wildberries',
    color: '#cb11ab',
    positive: 22,
    negative: 7,
    neutral: 6,
    reviews: [
      { author: 'Анастасия К.', rating: 5, text: 'Заказала на WB, пришло очень быстро — за два дня. Качество отличное, всё совпадает с фото. Беру уже второй раз, не разочаровала.',    sentiment: 'positive' },
      { author: 'Сергей Т.',    rating: 2, text: 'Разочарован. Качество значительно хуже чем на фото. Выглядит дешевле раза в три. Жаль потраченных денег.',                            sentiment: 'negative' },
      { author: 'Ирина В.',     rating: 5, text: 'Потрясающий товар! Уже месяц пользуюсь — никаких нареканий. Рекомендую всем своим знакомым, уже несколько купили.',                   sentiment: 'positive' },
      { author: 'Дмитрий Ф.',   rating: 3, text: 'На три с плюсом. Товар рабочий, но ожидал большего. Инструкция почти непонятная, разбирался сам. Посмотрим как прослужит.',           sentiment: 'neutral'  },
      { author: 'Артём Н.',     rating: 1, text: 'Пришёл бракованный товар. Написал продавцу — пропал. Открыл спор, деньги вернули через 10 дней. Нервы не стоят того.',               sentiment: 'negative' },
      { author: 'Тимур А.',     rating: 5, text: 'Топ! Использую уже три месяца — полный восторг. Качество держится, внешний вид не меняется. Брал ещё маме — тоже довольна.',          sentiment: 'positive' },
      { author: 'Валерия О.',   rating: 3, text: 'Обычный товар, ничего выдающегося. Работает как надо, претензий к функционалу нет. Но дизайн можно было сделать лучше.',              sentiment: 'neutral'  },
      { author: 'Геннадий В.',  rating: 5, text: 'Шикарный товар! Дочь в восторге. Качество намного лучше чем ожидал. Продавец молодец, положил бонус в коробку.',                     sentiment: 'positive' },
    ],
  },
  yandex_market: {
    label: 'Яндекс.Маркет',
    color: '#fc3f1d',
    positive: 20,
    negative: 7,
    neutral: 8,
    reviews: [
      { author: 'Александра Н.', rating: 5, text: 'Нашла этот товар на Яндекс.Маркете — и не пожалела. Цена ниже чем в других магазинах, качество отличное. Рекомендую!',              sentiment: 'positive' },
      { author: 'Олег С.',       rating: 2, text: 'Расстроился. Заказал через Маркет, продавец оказался ненадёжным. Товар пришёл не в том комплекте. Возврат сделали.',                 sentiment: 'negative' },
      { author: 'Тамара К.',     rating: 5, text: 'Великолепно! Уже три покупки через Маркет у этого продавца — всегда на высоте. Спасибо Яндексу за удобный сервис!',                  sentiment: 'positive' },
      { author: 'Денис П.',      rating: 3, text: 'Нормально, но не выдающееся. Ожидал большего на основе отзывов. Возможно, мне попался другой экземпляр. Работает как надо.',         sentiment: 'neutral'  },
      { author: 'Игорь Ф.',      rating: 1, text: 'Ужасно. Описание на Маркете и реальный товар — небо и земля. Фотографии явно не этого товара. Возврат на 2 недели.',                 sentiment: 'negative' },
      { author: 'Людмила А.',    rating: 5, text: 'Очень довольна! Выбрала по рейтингу на Маркете — не ошиблась. Качество соответствует цене полностью. Буду брать ещё.',               sentiment: 'positive' },
      { author: 'Максим Б.',     rating: 4, text: 'Хороший товар. Яндекс.Маркет отлично подобрал по параметрам. Доставка пришлась ждать чуть дольше обещанного, но товар стоит того.', sentiment: 'positive' },
      { author: 'Нина В.',       rating: 5, text: 'Отличная покупка через Яндекс.Маркет! Нашла по лучшей цене среди всех предложений. Качество выше ожиданий. Спасибо!',               sentiment: 'positive' },
    ],
  },
};

// ─── Типы ────────────────────────────────────────────────────────────────────
interface Summary {
  totalReviews: number;
  totalProducts: number;
  averageRating: number;
  distribution: { positive: number; negative: number; neutral: number; total: number };
}

interface TimelinePoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
}

interface Keyword {
  word: string;
  count: number;
  sentiment: string;
}

// ─── Компонент ───────────────────────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const { activeTask, setTaskProgress, setTaskComplete, setTaskError, clearTask } = useSocketStore();

  interface AspectItem { aspect: string; label: 'positive'|'negative'|'neutral'; label_ru: string; mentions: number; }

  const [summary, setSummary]   = useState<Summary | null>(null);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [keywords, setKeywords] = useState<{ positive: Keyword[]; negative: Keyword[] }>({ positive: [], negative: [] });
  const [aspects, setAspects]   = useState<AspectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<number>(30);
  const [parseUrl, setParseUrl] = useState('');
  const [marketplace, setMarketplace] = useState<'wildberries' | 'ozon' | 'yandex_market'>('wildberries');
  const [parseError, setParseError] = useState('');
  const [parseMsg, setParseMsg] = useState('');

  // Mock reviews
  const [selectedMarket, setSelectedMarket] = useState<string>('ozon');

  // Demo & CSV
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoMsg, setDemoMsg] = useState('');
  const [showCsv, setShowCsv] = useState(false);
  const [csvContent, setCsvContent] = useState('');
  const [csvProductName, setCsvProductName] = useState('');
  const [csvMarketplace, setCsvMarketplace] = useState('csv');
  const [csvMsg, setCsvMsg] = useState('');
  const [csvLoading, setCsvLoading] = useState(false);

  // ── Загрузка данных ──────────────────────────────────────────────────────
  const loadData = useCallback(async (d: number = days) => {
    try {
      setLoading(true);
      const [sRes, tRes, kRes, aspRes] = await Promise.all([
        api.get<{ data: Summary }>('/analytics/summary'),
        api.get<{ data: TimelinePoint[] }>(`/analytics/timeline?days=${d}`),
        api.get<{ data: { positive: Keyword[]; negative: Keyword[] } }>('/analytics/keywords?limit=10'),
        api.get<{ data: { aspects: AspectItem[] } }>('/analytics/aspects'),
      ]);
      setSummary(sRes.data.data);
      setTimeline(tRes.data.data);
      setKeywords(kRes.data.data);
      setAspects(aspRes.data.data.aspects ?? []);
    } catch (e) {
      console.error('Ошибка загрузки данных:', e);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadData();
    const s = socketService.connect();
    const onConnect    = () => useSocketStore.getState().setConnected(true);
    const onDisconnect = () => useSocketStore.getState().setConnected(false);
    s.on('connect',    onConnect);
    s.on('disconnect', onDisconnect);
    return () => {
      s.off('connect',    onConnect);
      s.off('disconnect', onDisconnect);
      s.removeAllListeners('parsing:progress');
      s.removeAllListeners('parsing:completed');
      s.removeAllListeners('parsing:error');
      socketService.disconnect();
    };
  }, [loadData]);

  // ── Демо-данные ──────────────────────────────────────────────────────────
  const handleLoadDemo = async () => {
    setDemoLoading(true);
    setDemoMsg('');
    try {
      const res = await api.post<{ message: string }>('/demo/seed', {});
      setDemoMsg(res.data.message || 'Демо-данные загружены!');
      loadData();
    } catch (e: any) {
      setDemoMsg('Ошибка: ' + (e.response?.data?.message || e.message));
    } finally {
      setDemoLoading(false);
    }
  };

  // ── CSV импорт ────────────────────────────────────────────────────────────
  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setCsvMsg('');
    setCsvLoading(true);
    try {
      const res = await api.post<{ message: string }>('/demo/import-csv', {
        productName: csvProductName,
        marketplace: csvMarketplace,
        csvContent
      });
      setCsvMsg(res.data.message || 'Импорт завершён!');
      setCsvContent('');
      setCsvProductName('');
      loadData();
    } catch (e: any) {
      setCsvMsg('Ошибка: ' + (e.response?.data?.message || e.message));
    } finally {
      setCsvLoading(false);
    }
  };

  // ── Запуск парсинга ──────────────────────────────────────────────────────
  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    setParseError('');
    setParseMsg('');
    clearTask();

    try {
      const res = await api.post<{ data: { taskId: string; message: string } }>('/parsing/start', {
        productUrl: parseUrl,
        marketplace
      });
      const taskId = res.data.data.taskId;
      setParseMsg(`Задача создана: ${taskId}`);
      setTaskProgress({ taskId, progress: 0, parsedReviews: 0, totalReviews: 0, message: 'Запуск...' });

      socketService.subscribeToTask(
        taskId,
        (d) => setTaskProgress({ taskId, progress: d.progress, parsedReviews: d.parsedReviews, totalReviews: d.totalReviews, message: d.message }),
        (d) => { setTaskComplete(taskId, d.totalReviews); loadData(); },
        (d) => setTaskError(taskId, d.error)
      );
    } catch (err: any) {
      setParseError(err.response?.data?.message || 'Ошибка запуска парсинга');
    }
  };

  // ─── Данные для графиков ─────────────────────────────────────────────────
  const doughnutData = {
    labels: ['Позитивные', 'Негативные', 'Нейтральные'],
    datasets: [{
      data: summary
        ? [summary.distribution.positive, summary.distribution.negative, summary.distribution.neutral]
        : [0, 0, 0],
      backgroundColor: ['#9acd32', '#f44336', '#9e9e9e'],
      borderWidth: 2,
      borderColor: '#1e1e2e'
    }]
  };

  const lineData = {
    labels: timeline.map(p => p.date),
    datasets: [
      { label: 'Позитивные', data: timeline.map(p => p.positive), borderColor: '#9acd32', backgroundColor: 'rgba(154,205,50,0.1)', tension: 0.3, fill: true },
      { label: 'Негативные', data: timeline.map(p => p.negative), borderColor: '#f44336', backgroundColor: 'rgba(244,67,54,0.1)', tension: 0.3, fill: true },
      { label: 'Нейтральные', data: timeline.map(p => p.neutral), borderColor: '#9e9e9e', backgroundColor: 'rgba(158,158,158,0.1)', tension: 0.3, fill: true }
    ]
  };

  const kwPos = keywords.positive.slice(0, 8);
  const kwNeg = keywords.negative.slice(0, 8);

  const barData = {
    labels: [...kwPos.map(k => k.word), ...kwNeg.map(k => k.word)],
    datasets: [{
      label: 'Частота',
      data: [...kwPos.map(k => k.count), ...kwNeg.map(k => -k.count)],
      backgroundColor: [
        ...kwPos.map(() => '#9acd32'),
        ...kwNeg.map(() => '#f44336')
      ]
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#cdd6f4' } } },
    scales: { x: { ticks: { color: '#cdd6f4' } }, y: { ticks: { color: '#cdd6f4' } } }
  };

  const handleDownloadPdf = () => {
    if (!summary) return;
    generatePdfReport({
      summary: { ...summary, topProducts: [] },
      aspects,
    });
  };

  if (loading) return <div className="loading">Загрузка данных...</div>;

  return (
    <div className="dashboard">
      {/* ── Шапка с кнопкой PDF ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">Дашборд</h1>
        <button
          className="btn-primary"
          onClick={handleDownloadPdf}
          disabled={!summary}
          style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
        >
          ⬇ Скачать PDF-отчёт
        </button>
      </div>

      {/* ── Карточки сводки ── */}
      <div className="stat-grid">
        <div className="stat-card stat-reviews">
          <div className="stat-value">{summary?.totalReviews ?? 0}</div>
          <div className="stat-label">Отзывов</div>
        </div>
        <div className="stat-card stat-products">
          <div className="stat-value">{summary?.totalProducts ?? 0}</div>
          <div className="stat-label">Продуктов</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary?.averageRating ?? '—'}</div>
          <div className="stat-label">Средний рейтинг</div>
        </div>
        <div className="stat-card positive">
          <div className="stat-value">{summary?.distribution.positive ?? 0}</div>
          <div className="stat-label">Позитивных</div>
        </div>
        <div className="stat-card negative">
          <div className="stat-value">{summary?.distribution.negative ?? 0}</div>
          <div className="stat-label">Негативных</div>
        </div>
      </div>

      {/* ── Форма парсинга ── */}
      <div className="card">
        <h2 className="card-title">Запустить парсинг</h2>
        <form onSubmit={handleParse} className="parse-form">
          <input
            type="url"
            placeholder="https://www.wildberries.ru/catalog/..."
            value={parseUrl}
            onChange={e => setParseUrl(e.target.value)}
            required
            className="parse-input"
          />
          <select
            value={marketplace}
            onChange={e => setMarketplace(e.target.value as any)}
            className="parse-select"
          >
            <option value="wildberries">Wildberries</option>
            <option value="ozon">Ozon</option>
            <option value="yandex_market">Яндекс.Маркет</option>
          </select>
          <button type="submit" className="btn-orange">Парсить</button>
        </form>
        {parseError && <div className="form-error">{parseError}</div>}
        {parseMsg  && <div className="form-success">{parseMsg}</div>}

        {/* Прогресс задачи */}
        {activeTask && (
          <div className="task-progress">
            <div className="task-header">
              <span>Задача: {activeTask.taskId.slice(0, 8)}…</span>
              <span className={`task-status ${activeTask.status}`}>
                {activeTask.status === 'running' && '⏳ '}
                {activeTask.status === 'completed' && '✅ '}
                {activeTask.status === 'error' && '❌ '}
                {activeTask.status}
              </span>
            </div>
            <div className="progress-bar-wrap">
              <div className="progress-bar" style={{ width: `${activeTask.progress}%` }} />
            </div>
            <div className="task-info">
              {activeTask.message} — {activeTask.parsedReviews}/{activeTask.totalReviews} отзывов ({activeTask.progress}%)
            </div>
          </div>
        )}
      </div>

      {/* ── Демо-данные ── */}
      <div className="card">
        <h2 className="card-title">Демо и импорт данных</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            className="btn-yellow"
            onClick={handleLoadDemo}
            disabled={demoLoading}
          >
            {demoLoading ? 'Загрузка...' : '🗂 Загрузить демо-данные (50 отзывов)'}
          </button>
          <button
            className="btn-primary"
            onClick={() => setShowCsv(v => !v)}
            style={{ background: '#6c757d' }}
          >
            📄 {showCsv ? 'Скрыть' : 'Импорт из CSV'}
          </button>
        </div>
        {demoMsg && <div className="form-success" style={{ marginTop: 8 }}>{demoMsg}</div>}

        {showCsv && (
          <form onSubmit={handleCsvImport} style={{ marginTop: 16 }}>
            <div style={{ marginBottom: 8, color: '#888', fontSize: 13 }}>
              Формат CSV: <code>author,rating,text,date</code> (колонка <code>text</code> обязательна)
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Название продукта"
                value={csvProductName}
                onChange={e => setCsvProductName(e.target.value)}
                className="parse-input"
                style={{ flex: 1, minWidth: 200 }}
              />
              <input
                type="text"
                placeholder="Маркетплейс (csv, ozon, wb...)"
                value={csvMarketplace}
                onChange={e => setCsvMarketplace(e.target.value)}
                className="parse-input"
                style={{ flex: 1, minWidth: 150 }}
              />
            </div>
            <textarea
              placeholder={`author,rating,text,date\nИван,5,"Отличный товар!",2024-01-15\nМария,2,"Плохое качество",2024-01-16`}
              value={csvContent}
              onChange={e => setCsvContent(e.target.value)}
              rows={8}
              style={{
                width: '100%', boxSizing: 'border-box', background: '#1e1e2e',
                color: '#cdd6f4', border: '1px solid #313244', borderRadius: 6,
                padding: 10, fontFamily: 'monospace', fontSize: 13, marginBottom: 8
              }}
            />
            <button type="submit" className="btn-primary" disabled={csvLoading || !csvContent}>
              {csvLoading ? 'Импорт...' : 'Импортировать'}
            </button>
            {csvMsg && <div className="form-success" style={{ marginTop: 8 }}>{csvMsg}</div>}
          </form>
        )}
      </div>

      {/* ── Мок-отзывы маркетплейсов ── */}
      <div className="card">
        <h2 className="card-title">Отзывы по маркетплейсам (демо)</h2>

        {/* Переключатель маркетплейса */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {Object.entries(MOCK_MARKETPLACES).map(([key, mp]) => (
            <button
              key={key}
              onClick={() => setSelectedMarket(key)}
              style={{
                padding: '6px 18px',
                borderRadius: 20,
                border: `2px solid ${mp.color}`,
                background: selectedMarket === key ? mp.color : 'transparent',
                color: selectedMarket === key ? '#fff' : mp.color,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all .2s',
              }}
            >
              {mp.label}
            </button>
          ))}
        </div>

        {/* Сводка по выбранному маркетплейсу */}
        {(() => {
          const mp = MOCK_MARKETPLACES[selectedMarket];
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Мини-статистика */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {[
                  { label: 'Позитивных', value: mp.positive, color: '#9acd32' },
                  { label: 'Негативных',  value: mp.negative,  color: '#f44336' },
                  { label: 'Нейтральных', value: mp.neutral,   color: '#9e9e9e' },
                ].map(s => (
                  <div key={s.label} style={{
                    background: '#181825', borderRadius: 10,
                    padding: '10px 20px', minWidth: 110, textAlign: 'center',
                    border: `1px solid ${s.color}44`
                  }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Список отзывов */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mp.reviews.map((r, i) => {
                  const sentColor = r.sentiment === 'positive' ? '#9acd32'
                    : r.sentiment === 'negative' ? '#f44336' : '#9e9e9e';
                  return (
                    <div key={i} style={{
                      background: '#181825', borderRadius: 10, padding: '12px 16px',
                      borderLeft: `4px solid ${sentColor}`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 600, color: '#cdd6f4' }}>{r.author}</span>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span style={{ color: '#f9e2af', fontSize: 13 }}>
                            {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                          </span>
                          <span style={{
                            fontSize: 11, fontWeight: 700, padding: '2px 8px',
                            borderRadius: 10, background: sentColor + '33', color: sentColor
                          }}>
                            {r.sentiment === 'positive' ? 'позитив' : r.sentiment === 'negative' ? 'негатив' : 'нейтраль'}
                          </span>
                        </div>
                      </div>
                      <div style={{ color: '#a6adc8', fontSize: 14 }}>{r.text}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── График отзывов по маркетплейсам ── */}
      <div className="card">
        <h2 className="card-title">Сравнение отзывов по маркетплейсам</h2>
        <div className="chart-wrap">
          <Bar
            data={{
              labels: Object.values(MOCK_MARKETPLACES).map(m => m.label),
              datasets: [
                {
                  label: 'Позитивные',
                  data: Object.values(MOCK_MARKETPLACES).map(m => m.positive),
                  backgroundColor: '#9acd32cc',
                  borderColor: '#9acd32',
                  borderWidth: 2,
                  borderRadius: 6,
                },
                {
                  label: 'Негативные',
                  data: Object.values(MOCK_MARKETPLACES).map(m => m.negative),
                  backgroundColor: '#f44336cc',
                  borderColor: '#f44336',
                  borderWidth: 2,
                  borderRadius: 6,
                },
                {
                  label: 'Нейтральные',
                  data: Object.values(MOCK_MARKETPLACES).map(m => m.neutral),
                  backgroundColor: '#9e9e9ecc',
                  borderColor: '#9e9e9e',
                  borderWidth: 2,
                  borderRadius: 6,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { labels: { color: '#cdd6f4' } },
                tooltip: { mode: 'index', intersect: false },
              },
              scales: {
                x: { ticks: { color: '#cdd6f4' }, grid: { color: '#313244' } },
                y: { ticks: { color: '#cdd6f4' }, grid: { color: '#313244' }, beginAtZero: true },
              },
            } as any}
          />
        </div>
      </div>

      {/* ── Аспектный анализ ── */}
      {aspects.length > 0 && (
        <div className="card">
          <h2 className="card-title">Аспектный анализ тональности</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {aspects.map(asp => {
              const color = asp.label === 'positive' ? '#9acd32'
                : asp.label === 'negative' ? '#f38ba8' : '#9e9e9e';
              const icon  = asp.label === 'positive' ? '↑' : asp.label === 'negative' ? '↓' : '→';
              return (
                <div key={asp.aspect} style={{
                  background: '#181825', border: `1px solid ${color}44`,
                  borderRadius: 10, padding: '14px 20px',
                  minWidth: 140, flex: '1 1 140px',
                }}>
                  <div style={{ fontSize: 13, color: '#a6adc8', marginBottom: 6 }}>{asp.label_ru}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 22, fontWeight: 700, color }}>{icon}</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color }}>
                        {asp.label === 'positive' ? 'Позитивно' : asp.label === 'negative' ? 'Негативно' : 'Нейтрально'}
                      </div>
                      <div style={{ fontSize: 11, color: '#a6adc8' }}>{asp.mentions} упоминаний</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Графики ── */}
      <div className="charts-grid">
        {/* Пирог тональностей */}
        <div className="card">
          <h2 className="card-title">Распределение тональностей</h2>
          <div className="chart-wrap">
            <Doughnut data={doughnutData} options={{ ...chartOptions, scales: undefined } as any} />
          </div>
        </div>

        {/* Временная шкала */}
        <div className="card chart-wide">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 className="card-title" style={{ margin: 0 }}>Тональности по времени</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              {[7, 14, 30, 90].map(d => (
                <button
                  key={d}
                  onClick={() => { setDays(d); loadData(d); }}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 6,
                    border: `1px solid ${days === d ? '#89b4fa' : '#45475a'}`,
                    background: days === d ? 'rgba(137,180,250,0.15)' : 'transparent',
                    color: days === d ? '#89b4fa' : '#a6adc8',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >{d}д</button>
              ))}
            </div>
          </div>
          <div className="chart-wrap">
            {timeline.length > 0
              ? <Line data={lineData} options={chartOptions as any} />
              : <div className="no-data">Нет данных за последние {days} дней</div>}
          </div>
        </div>

        {/* Ключевые слова */}
        <div className="card chart-wide">
          <h2 className="card-title">Топ ключевых слов (+ позитив / − негатив)</h2>
          <div className="chart-wrap">
            {(kwPos.length + kwNeg.length) > 0
              ? <Bar data={barData} options={chartOptions as any} />
              : <div className="no-data">Нет данных для отображения</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
