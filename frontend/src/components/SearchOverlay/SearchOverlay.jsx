import { useState, useEffect, useMemo } from 'react';
import ProductCard from '../ProductCard/ProductCard';
import { useCatalog } from '../../context/CatalogContext';
import styles from './SearchOverlay.module.css';

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('');
  const { products } = useCatalog();

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        document.getElementById('search-input')?.focus();
      }, 100);
    } else {
      document.body.style.overflow = '';
      setQuery('');
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return products.filter((p) => {
      const inName = (p.name || '').toLowerCase().includes(q);
      const inCat = (p.category || '').toLowerCase().includes(q);
      const inDesc = (p.description || '').toLowerCase().includes(q);
      return inName || inCat || inDesc;
    });
  }, [query, products]);

  return (
    <div className={`${styles.overlay} ${open ? styles.open : ''}`} role="dialog">
      <div className={styles['overlay-inner']}>
        <div className={styles['overlay-top']}>
          <button
            className={styles['close-btn']}
            aria-label="Close search"
            onClick={onClose}
          >
            <svg className={styles['close-icon']} viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div>
          <div className={styles['search-label']}>Search</div>
          <div className={styles['search-input-wrap']}>
            <input
              id="search-input"
              type="text"
              className={styles['search-input']}
              placeholder="Search products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <svg className={styles['search-icon']} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
        </div>

        {query.trim() ? (
          <>
            <div className={styles['results-heading']}>
              {results.length} Result{results.length !== 1 ? 's' : ''}
            </div>
            {results.length > 0 ? (
              <div className={styles['results-grid']}>
                {results.slice(0, 8).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <p className={styles['empty-text']}>
                No products found for "{query}".
              </p>
            )}
          </>
        ) : (
          <p className={styles['placeholder-text']}>
            Start typing to search our collection.
          </p>
        )}
      </div>
    </div>
  );
}
