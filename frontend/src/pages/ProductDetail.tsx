// src/pages/ProductDetail.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
import { generatePdfReport } from '../services/pdf.service';

ChartJS.register(
  ArcElement, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend
);

// ─── Типы ─────────────────────────────────────────────────────────────────────
interface ProductAnalytics {
  product: {
    id: number;
    name: string;
    brand?: string;
    marketplace: string;
    url: string;
    external_id: string;
    created_at: string;
  };
  distribution: {
    positive: number;
    negative: number;
    neutral: number;
    total: number;
    positivePercent: number;
    negativePercent: number;
    neutralPercent: number;
  };
  timeline: Array<{ date: string; positive: number; negative: number; neutral: number; total: number }>;
  keywords: {
    positive: Array<{ word: string; count: number }>;
    negative: Array<{ word: string; count: number }>;
  };
  averageRating: number;
}

interface Review {
  id: number;
  author: string;
  rating: number;
  text: string;
  date: string;
  sentiment_label: 'positive' | 'negative' | 'neutral';
  sentiment_score: number;
  pros?: string;
  cons?: string;
}

const SENTIMENT_LABEL: Record<string, string> = {
  positive: 'Позитивный',
  negative: 'Негативный',
  neutral:  'Нейтральный'
};

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'var(--green)',
  negative: 'var(--red)',
  neutral:  'var(--text-sub)'
};

const MARKETPLACE_LABELS: Record<string, string> = {
  wildberries:  'Wildberries',
  ozon:         'Ozon',
  yandex_market:'Яндекс.Маркет',
  demo:         'Демо',
  csv:          'CSV импорт'
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#cdd6f4' } } },
  scales: { x: { ticks: { color: '#cdd6f4' } }, y: { ticks: { color: '#cdd6f4' } } }
};

// ─── Хелпер экспорта ──────────────────────────────────────────────────────────
const downloadExport = async (productId: string, format: 'json' | 'csv') => {
  const token = localStorage.getItem('token');
  const res = await fetch(
    `${process.env.REACT_APP_API_URL || 'http://localhost:3000'}/api/export/${format}?productId=${productId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error('Ошибка экспорта');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reviews_product_${productId}_${Date.now()}.${format}`;
  a.click();
  URL.revokeObjectURL(url);
};

// ─── Компонент ─────────────────────────────────────────────────────────────────
const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [exportError, setExportError] = useState('');

  interface AspectItem { aspect: string; label: 'positive'|'negative'|'neutral'; label_ru: string; mentions: number; }

  const [analytics, setAnalytics] = useState<ProductAnalytics | null>(null);
  const [aspects, setAspects]     = useState<AspectItem[]>([]);
  const [reviews, setReviews]     = useState<Review[]>([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(0);
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [loadingReviews,   setLoadingReviews]   = useState(false);
  const [error, setError] = useState('');

  const LIMIT = 20;

  // ── Аналитика ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    setLoadingAnalytics(true);
    Promise.all([
      api.get<{ data: ProductAnalytics }>(`/analytics/product/${id}`),
      api.get<{ data: { aspects: AspectItem[] } }>(`/analytics/aspects?productId=${id}`),
    ])
      .then(([aRes, aspRes]) => {
        setAnalytics(aRes.data.data);
        setAspects(aspRes.data.data.aspects ?? []);
      })
      .catch(e => setError(e.response?.data?.message || 'Ошибка загрузки аналитики'))
      .finally(() => setLoadingAnalytics(false));
  }, [id]);

  // ── Отзывы ──────────────────────────────────────────────────────────────────
  const loadReviews = useCallback(async (p: number, sentiment: string) => {
    if (!id) return;
    setLoadingReviews(true);
    try {
      const params = new URLSearchParams({
        limit: String(LIMIT),
        offset: String(p * LIMIT),
        ...(sentiment ? { sentiment } : {})
      });
      const r = await api.get<{ data: { reviews: Review[]; total: number } }>(
        `/parsing/results/${id}?${params}`
      );
      setReviews(r.data.data.reviews);
      setTotal(r.data.data.total);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Ошибка загрузки отзывов');
    } finally {
      setLoadingReviews(false);
    }
  }, [id]);

  useEffect(() => {
    loadReviews(page, sentimentFilter);
  }, [loadReviews, page, sentimentFilter]);

  const handleSentimentFilter = (s: string) => {
    setSentimentFilter(s);
    setPage(0);
  };

  // ── Данные графиков ─────────────────────────────────────────────────────────
  const doughnutData = analytics
    ? {
        labels: ['Позитивные', 'Негативные', 'Нейтральные'],
        datasets: [{
          data: [
            analytics.distribution.positive,
            analytics.distribution.negative,
            analytics.distribution.neutral
          ],
          backgroundColor: ['#9acd32', '#f44336', '#9e9e9e'],
          borderWidth: 2,
          borderColor: '#1e1e2e'
        }]
      }
    : null;

  const lineData = analytics
    ? {
        labels: analytics.timeline.map(p => p.date),
        datasets: [
          { label: 'Позитивные', data: analytics.timeline.map(p => p.positive), borderColor: '#9acd32', backgroundColor: 'rgba(154,205,50,0.1)', tension: 0.3, fill: true },
          { label: 'Негативные', data: analytics.timeline.map(p => p.negative), borderColor: '#f44336', backgroundColor: 'rgba(244,67,54,0.1)', tension: 0.3, fill: true },
          { label: 'Нейтральные', data: analytics.timeline.map(p => p.neutral), borderColor: '#9e9e9e', backgroundColor: 'rgba(158,158,158,0.1)', tension: 0.3, fill: true }
        ]
      }
    : null;

  const kwPos = (analytics?.keywords.positive ?? []).slice(0, 8);
  const kwNeg = (analytics?.keywords.negative ?? []).slice(0, 8);
  const barData = {
    labels: [...kwPos.map(k => k.word), ...kwNeg.map(k => k.word)],
    datasets: [{
      label: 'Частота',
      data: [...kwPos.map(k => k.count), ...kwNeg.map(k => -k.count)],
      backgroundColor: [...kwPos.map(() => '#9acd32'), ...kwNeg.map(() => '#f44336')]
    }]
  };

  // ── Рендер ─────────────────────────────────────────────────────────────────
  if (loadingAnalytics) return <div className="loading">Загрузка аналитики...</div>;
  if (error && !analytics) return <div className="form-error" style={{ margin: 20 }}>{error}</div>;
  if (!analytics) return null;

  const { product, distribution, averageRating } = analytics;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="product-detail">
      {/* ── Шапка ── */}
      <div className="detail-header">
        <button className="btn-back" onClick={() => navigate('/products')}>← Назад</button>
        <div className="detail-title-block">
          <h1 className="page-title">{product.name || 'Без названия'}</h1>
          <div className="detail-meta">
            <span className="detail-marketplace">
              {MARKETPLACE_LABELS[product.marketplace] ?? product.marketplace}
            </span>
            {product.brand && <span className="detail-brand">{product.brand}</span>}
            <a href={product.url} target="_blank" rel="noopener noreferrer" className="detail-url">
              Открыть на маркетплейсе ↗
            </a>
          </div>
        </div>
        <div className="export-buttons">
          <button
            className="btn-export"
            onClick={async () => {
              setExportError('');
              try { await downloadExport(id!, 'csv'); }
              catch { setExportError('Ошибка экспорта CSV'); }
            }}
          >
            ⬇ CSV
          </button>
          <button
            className="btn-export"
            onClick={async () => {
              setExportError('');
              try { await downloadExport(id!, 'json'); }
              catch { setExportError('Ошибка экспорта JSON'); }
            }}
          >
            ⬇ JSON
          </button>
          <button
            className="btn-export"
            onClick={() => {
              if (!analytics) return;
              generatePdfReport({
                productName: analytics.product.name,
                summary: {
                  totalReviews:  analytics.distribution.total,
                  totalProducts: 1,
                  averageRating: analytics.averageRating,
                  distribution:  analytics.distribution,
                },
                aspects,
                reviews: reviews.map(r => ({
                  author:          r.author,
                  rating:          r.rating,
                  text:            r.text,
                  date:            r.date,
                  sentiment_label: r.sentiment_label,
                })),
              });
            }}
          >
            ⬇ PDF
          </button>
        </div>
      </div>
      {exportError && <div className="form-error">{exportError}</div>}

      {/* ── Сводка ── */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-value">{distribution.total}</div>
          <div className="stat-label">Всего отзывов</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{averageRating}</div>
          <div className="stat-label">Средний рейтинг</div>
        </div>
        <div className="stat-card positive">
          <div className="stat-value">{distribution.positivePercent}%</div>
          <div className="stat-label">Позитивных ({distribution.positive})</div>
        </div>
        <div className="stat-card negative">
          <div className="stat-value">{distribution.negativePercent}%</div>
          <div className="stat-label">Негативных ({distribution.negative})</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{distribution.neutralPercent}%</div>
          <div className="stat-label">Нейтральных ({distribution.neutral})</div>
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
                  background: '#181825',
                  border: `1px solid ${color}44`,
                  borderRadius: 10,
                  padding: '14px 20px',
                  minWidth: 140,
                  flex: '1 1 140px',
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
        <div className="card">
          <h2 className="card-title">Тональности</h2>
          <div className="chart-wrap">
            {doughnutData && (
              <Doughnut data={doughnutData} options={{ ...chartOptions, scales: undefined } as any} />
            )}
          </div>
        </div>

        <div className="card chart-wide">
          <h2 className="card-title" style={{ color: '#f07830' }}>Динамика (30 дней)</h2>
          <div className="chart-wrap">
            {lineData && analytics.timeline.length > 0
              ? <Line data={lineData} options={chartOptions as any} />
              : <div className="no-data">Нет данных за последние 30 дней</div>}
          </div>
        </div>

        <div className="card chart-wide">
          <h2 className="card-title" style={{ color: '#f9e2af' }}>Ключевые слова</h2>
          <div className="chart-wrap">
            {(kwPos.length + kwNeg.length) > 0
              ? <Bar data={barData} options={chartOptions as any} />
              : <div className="no-data">Недостаточно данных</div>}
          </div>
        </div>
      </div>

      {/* ── Список отзывов ── */}
      <div className="card">
        <div className="reviews-header">
          <h2 className="card-title" style={{ margin: 0 }}>
            Отзывы ({total})
          </h2>
          <div className="reviews-filter">
            {['', 'positive', 'negative', 'neutral'].map(s => (
              <button
                key={s}
                className={`filter-btn ${sentimentFilter === s ? 'active' : ''}`}
                onClick={() => handleSentimentFilter(s)}
              >
                {s === '' ? 'Все' : SENTIMENT_LABEL[s]}
              </button>
            ))}
          </div>
        </div>

        {loadingReviews ? (
          <div className="loading">Загрузка отзывов...</div>
        ) : reviews.length === 0 ? (
          <div className="no-data" style={{ padding: '30px 0' }}>Нет отзывов</div>
        ) : (
          <>
            <div className="reviews-list">
              {reviews.map(review => (
                <div key={review.id} className="review-item">
                  <div className="review-meta">
                    <span className="review-author">{review.author}</span>
                    <span className="review-rating">
                      {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                    </span>
                    <span
                      className="review-sentiment"
                      style={{ color: SENTIMENT_COLOR[review.sentiment_label] }}
                    >
                      {SENTIMENT_LABEL[review.sentiment_label]}
                    </span>
                    <span className="review-date">
                      {new Date(review.date).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                  {review.pros && (
                    <div className="review-pros"><strong>Достоинства:</strong> {review.pros}</div>
                  )}
                  {review.cons && (
                    <div className="review-cons"><strong>Недостатки:</strong> {review.cons}</div>
                  )}
                  <div className="review-text">{review.text}</div>
                </div>
              ))}
            </div>

            {/* Пагинация */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="page-btn"
                  disabled={page === 0}
                  onClick={() => setPage(p => p - 1)}
                >
                  ← Назад
                </button>
                <span className="page-info">
                  Страница {page + 1} из {totalPages}
                </span>
                <button
                  className="page-btn"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  Вперёд →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
