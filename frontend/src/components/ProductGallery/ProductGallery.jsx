import { useState } from 'react';
import styles from './ProductGallery.module.css';

export default function ProductGallery({ images = [] }) {
  const [active, setActive] = useState(0);

  return (
    <div className={styles.gallery}>
      <div className={styles['main-wrap']}>
        {images[active] && (
          <img
            src={images[active]}
            alt={`Product view ${active + 1}`}
            className={styles['main-image']}
          />
        )}
      </div>
      {images.length > 1 && (
        <div className={styles.thumbs}>
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              className={`${styles.thumb} ${i === active ? styles.active : ''}`}
              onClick={() => setActive(i)}
              aria-label={`View ${i + 1}`}
            >
              <img src={img} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
