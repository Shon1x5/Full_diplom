// src/pages/Products.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api.service';

interface Product {
  id: number;
  name: string;
  brand?: string;
  external_id: string;
  marketplace: string;
  url: string;
  created_at: string;
}

interface ReviewsCount {
  [productId: number]: number;
}

const MARKETPLACE_LABELS: Record<string, string> = {
  wildberries:  'Wildberries',
  ozon:         'Ozon',
  yandex_market:'Яндекс.Маркет',
  demo:         'Демо',
  csv:          'CSV импорт'
};

const MARKETPLACE_COLORS: Record<string, string> = {
  wildberries:  '#cb11ab',
  ozon:         '#005bff',
  yandex_market:'#fc3f1d',
  demo:         '#6c757d',
  csv:          '#20c997'
};

const Products: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [reviewCounts, setReviewCounts] = useState<ReviewsCount>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterMarketplace, setFilterMarketplace] = useState('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: Product[] }>('/parsing/products');
      const prods = res.data.data;
      setProducts(prods);

      const counts: ReviewsCount = {};
      await Promise.all(
        prods.map(async (p) => {
          try {
            const r = await api.get<{ data: { total: number } }>(
              `/parsing/results/${p.id}?limit=1&offset=0`
            );
            counts[p.id] = r.data.data.total;
          } catch {
            counts[p.id] = 0;
          }
        })
      );
      setReviewCounts(counts);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Ошибка загрузки продуктов');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async (e: React.MouseEvent, productId: number) => {
    e.stopPropagation();
    if (!window.confirm('Удалить продукт и все его отзывы?')) return;
    setDeletingId(productId);
    try {
      await api.delete(`/parsing/products/${productId}`);
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка удаления');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = products.filter((p) => {
    const matchSearch =
      search === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.external_id.includes(search);
    const matchMarket =
      filterMarketplace === 'all' || p.marketplace === filterMarketplace;
    return matchSearch && matchMarket;
  });

  if (loading) return <div className="loading">Загрузка продуктов...</div>;

  return (
    <div className="products-page">
      <div className="page-header">
        <h1 className="page-title">Продукты</h1>
        <span className="page-subtitle">{products.length} продуктов в базе</span>
      </div>

      {/* Фильтры */}
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Поиск по названию или ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filterMarketplace}
          onChange={(e) => setFilterMarketplace(e.target.value)}
          style={filterMarketplace === 'all' ? { color: '#f9e2af' } : {}}
        >
          <option value="all">Все маркетплейсы</option>
          <option value="wildberries">Wildberries</option>
          <option value="ozon">Ozon</option>
          <option value="yandex_market">Яндекс.Маркет</option>
          <option value="demo">Демо</option>
          <option value="csv">CSV импорт</option>
        </select>
      </div>

      {error && <div className="form-error">{error}</div>}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <div className="empty-text">
            {products.length === 0
              ? 'Нет продуктов. Запустите парсинг или загрузите демо-данные на дашборде.'
              : 'Ничего не найдено по заданным фильтрам.'}
          </div>
        </div>
      ) : (
        <div className="products-grid">
          {filtered.map((product) => (
            <div
              key={product.id}
              className="product-card"
              onClick={() => navigate(`/products/${product.id}`)}
            >
              <div className="product-card-header">
                <span
                  className="marketplace-badge"
                  style={{ background: MARKETPLACE_COLORS[product.marketplace] ?? '#888' }}
                >
                  {MARKETPLACE_LABELS[product.marketplace] ?? product.marketplace}
                </span>
                <span className="product-id">ID: {product.external_id}</span>
              </div>

              <div className="product-name">{product.name || 'Без названия'}</div>
              {product.brand && <div className="product-brand">{product.brand}</div>}

              <div className="product-card-footer">
                <div className="product-stat">
                  <span className="product-stat-value">
                    {reviewCounts[product.id] ?? '—'}
                  </span>
                  <span className="product-stat-label">отзывов</span>
                </div>
                <div className="product-stat">
                  <span className="product-stat-value">
                    {new Date(product.created_at).toLocaleDateString('ru-RU')}
                  </span>
                  <span className="product-stat-label">добавлен</span>
                </div>
              </div>

              <div className="product-card-actions">
                <span className="product-link-hint">Нажмите для аналитики →</span>
                <button
                  className="btn-delete-product"
                  disabled={deletingId === product.id}
                  onClick={(e) => handleDelete(e, product.id)}
                  title="Удалить продукт"
                >
                  {deletingId === product.id ? '...' : '🗑'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Products;
