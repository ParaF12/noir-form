import { useState, useEffect } from 'react';
import styles from './FilterDrawer.module.css';

export default function FilterDrawer({ open, onClose, filters, onApply }) {
  const [local, setLocal] = useState(filters);

  useEffect(() => {
    setLocal(filters);
  }, [filters, open]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const toggle = (key, value) => {
    setLocal((prev) => {
      const arr = prev[key] || [];
      if (arr.includes(value)) {
        return { ...prev, [key]: arr.filter((v) => v !== value) };
      }
      return { ...prev, [key]: [...arr, value] };
    });
  };

  const isActive = (key, value) => (local[key] || []).includes(value);

  const clear = () => {
    setLocal({ categories: [], sizes: [], availability: [], priceMin: '', priceMax: '' });
  };

  const apply = () => {
    onApply(local);
    onClose();
  };

  return (
    <div className={`${styles.drawer} ${open ? styles.open : ''}`}>
      <div className={styles['drawer-overlay']} onClick={onClose} />
      <div className={styles['drawer-panel']} role="dialog">
        <div className={styles['drawer-header']}>
          <div className={styles['drawer-title']}>Filter</div>
          <button className={styles['drawer-close']} onClick={onClose} aria-label="Close filter">
            <svg className={styles['close-icon']} viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className={styles['drawer-body']}>
          <div className={styles.section}>
            <div className={styles['section-title']}>Category</div>
            <div className={styles.options}>
              {['Head Wear', 'Outerwear', 'Top Wear', 'Bottom Wear', 'Accessories'].map((c) => (
                <button
                  key={c}
                  className={`${styles.option} ${isActive('categories', c) ? styles.active : ''}`}
                  onClick={() => toggle('categories', c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles['section-title']}>Size</div>
            <div className={styles.options}>
              {['R', 'M', 'L', 'XL'].map((s) => (
                <button
                  key={s}
                  className={`${styles.option} ${isActive('sizes', s) ? styles.active : ''}`}
                  onClick={() => toggle('sizes', s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles['section-title']}>Price</div>
            <div className={styles['price-range']}>
              <input
                type="number"
                placeholder="Min ฿"
                value={local.priceMin || ''}
                onChange={(e) => setLocal({ ...local, priceMin: e.target.value })}
              />
              <span>—</span>
              <input
                type="number"
                placeholder="Max ฿"
                value={local.priceMax || ''}
                onChange={(e) => setLocal({ ...local, priceMax: e.target.value })}
              />
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles['section-title']}>Availability</div>
            <div className={styles.options}>
              {['New', 'Sale', 'Sold Out'].map((a) => (
                <button
                  key={a}
                  className={`${styles.option} ${isActive('availability', a) ? styles.active : ''}`}
                  onClick={() => toggle('availability', a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className={styles['drawer-footer']}>
          <button className="btn btn-secondary btn-block" onClick={clear}>Clear</button>
          <button className="btn btn-primary btn-block" onClick={apply}>Apply</button>
        </div>
      </div>
    </div>
  );
}
