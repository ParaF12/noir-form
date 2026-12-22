import { useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }) {
  const [imgSrc, setImgSrc] = useState(product.images[0]);
  const [imgAlt, setImgAlt] = useState(product.images[1]);
  const fallbackNext = (src, setter) => {
    const idx = product.images.indexOf(src);
    if (idx >= 0 && idx + 1 < product.images.length) {
      setter(product.images[idx + 1]);
    }
  };

  return (
    <Link to={`/product/${product.slug}`} className={`${styles.card} ${product.soldOut ? styles['is-sold-out'] : ''}`}>
      <div className={styles['card-image-wrap']}>
        {product.sale && <span className={`${styles['card-badge']} ${styles['sale']}`}>Sale</span>}
        {product.newArrival && !product.sale && <span className={styles['card-badge']}>New</span>}
        {product.soldOut && <span className={`${styles['card-badge']} ${styles['sold-out']}`}>Sold Out</span>}
        <img
          src={imgSrc}
          alt={product.name}
          className={styles['card-image']}
          loading="lazy"
          onError={() => fallbackNext(imgSrc, setImgSrc)}
        />
        {imgAlt && (
          <img
            src={imgAlt}
            alt={`${product.name} alternate`}
            className={styles['card-image-second']}
            loading="lazy"
            onError={() => fallbackNext(imgAlt, setImgAlt)}
          />
        )}
        {!product.soldOut && <span className={styles['card-quick-add']}>Quick Add</span>}
      </div>
      <div className={styles['card-info']}>
        <span className={styles['card-category']}>
          {product.category.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
        </span>
        <h3 className={styles['card-name']}>{product.name}</h3>
        <div className={styles['card-prices']}>
          {product.oldPrice && (
            <span className={styles['card-old-price']}>฿{product.oldPrice.toLocaleString()}</span>
          )}
          <span className={styles['card-price']}>฿{product.price.toLocaleString()}</span>
        </div>
      </div>
    </Link>
  );
}
