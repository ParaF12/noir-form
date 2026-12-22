import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard/ProductCard';
import FilterDrawer from '../../components/FilterDrawer/FilterDrawer';
import Reveal from '../../components/Reveal/Reveal';
import { useCatalog } from '../../context/CatalogContext';
import styles from './Shop.module.css';

export default function Shop() {
  const { products, loading, error, categories, reload } = useCatalog();
  const [params, setParams] = useSearchParams();
  const catParam = params.get('cat') || 'all';
  const [activeCat, setActiveCat] = useState(catParam);
  const [filterOpen, setFilterOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [sort, setSort] = useState('featured');
  const [filters, setFilters] = useState({
    categories: [],
    sizes: [],
    availability: [],
    priceMin: '',
    priceMax: '',
  });

  useEffect(() => {
    setActiveCat(catParam);
  }, [catParam]);

  const handleCatChange = (cat) => {
    setActiveCat(cat);
    if (cat === 'all') {
      params.delete('cat');
    } else {
      params.set('cat', cat);
    }
    setParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filtered = useMemo(() => {
    let list = [...products];

    if (activeCat === 'new') list = list.filter((p) => p.newArrival);
    else if (activeCat !== 'all') list = list.filter((p) => p.category === activeCat);

    if (filters.sizes.length > 0) {
      list = list.filter((p) => p.sizes.some((s) => filters.sizes.includes(s)));
    }
    if (filters.availability.includes('Sale')) {
      list = list.filter((p) => p.sale);
    }
    if (filters.availability.includes('New')) {
      list = list.filter((p) => p.newArrival);
    }
    if (filters.availability.includes('Sold Out')) {
      list = list.filter((p) => p.soldOut);
    }
    if (filters.priceMin) {
      list = list.filter((p) => p.price >= Number(filters.priceMin));
    }
    if (filters.priceMax) {
      list = list.filter((p) => p.price <= Number(filters.priceMax));
    }

    switch (sort) {
      case 'price-low':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        list.sort((a, b) => (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0));
        break;
      default:
        break;
    }

    return list;
  }, [activeCat, filters, sort, products]);

  return (
    <main className={`${styles.page} container`}>
      <Reveal>
        <div className={styles.top}>
          <h1 className={styles.title}>Products</h1>
          <div className={styles.actions}>
            <button
              className={styles['action-btn']}
              onClick={() => setFilterOpen(true)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
              Filter
            </button>
            <select
              className={styles['sort-select']}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
            <button
              className={`${styles['action-btn']} ${styles['category-toggle-btn']} ${categoriesOpen ? styles.open : ''}`}
              onClick={() => setCategoriesOpen((v) => !v)}
              aria-expanded={categoriesOpen}
            >
              Category
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>
        </div>
      </Reveal>

      <div
        className={`${styles['categories-wrap']} ${categoriesOpen ? styles.open : ''}`}
        aria-hidden={!categoriesOpen}
      >
        <nav className={styles['category-nav']}>
          {categories.map((c) => (
            <button
              key={c.id}
              className={`${styles['category-link']} ${activeCat === c.id ? styles.active : ''}`}
              onClick={() => handleCatChange(c.id)}
            >
              {c.label}
            </button>
          ))}
        </nav>
      </div>

      <Reveal delay={1}>
        <div className={styles['results-count']}>
          {loading ? 'Loading…' : `${filtered.length} Product${filtered.length !== 1 ? 's' : ''}`}
          {!loading && !error && (
            <button
              type="button"
              className={styles['reload-btn']}
              onClick={() => reload()}
              title="Refresh catalog"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M23 4v6h-6" />
                <path d="M1 20v-6h6" />
                <path d="M20.49 9a9 9 0 0 0-14.79-3.1L1 14" />
                <path d="M3.51 15a9 9 0 0 0 14.79 3.1L23 10" />
              </svg>
              Refresh
            </button>
          )}
        </div>
      </Reveal>

      {error && !loading && (
        <Reveal>
          <div className={`${styles.empty} ${styles['empty--error']}`}>
            <div className={styles['empty-title']}>Couldn't load catalog</div>
            <div className={styles['empty-desc']}>{error}</div>
            <button type="button" className={styles['reload-btn']} onClick={() => reload()}>Try again</button>
          </div>
        </Reveal>
      )}

      {loading ? (
        <Reveal>
          <div className={styles.empty}>
            <div className={styles['empty-title']}>Loading products…</div>
            <div className={styles['empty-desc']}>Fetching the latest catalog.</div>
          </div>
        </Reveal>
      ) : filtered.length > 0 ? (
        <div className={styles['products-grid']}>
          {filtered.map((p, i) => (
            <Reveal key={p.id} delay={Math.min((i % 4) + 1, 4)}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      ) : (
        <Reveal>
          <div className={styles.empty}>
            <div className={styles['empty-title']}>No products found</div>
            <div className={styles['empty-desc']}>Try adjusting your filters or category.</div>
          </div>
        </Reveal>
      )}

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onApply={setFilters}
      />
    </main>
  );
}
