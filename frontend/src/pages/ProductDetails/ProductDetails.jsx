import { useState, useMemo, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import ProductGallery from '../../components/ProductGallery/ProductGallery';
import Accordion from '../../components/Accordion/Accordion';
import ProductCard from '../../components/ProductCard/ProductCard';
import Reveal from '../../components/Reveal/Reveal';
import { useCart } from '../../context/CartContext';
import { useCatalog, useProductBySlug } from '../../context/CatalogContext';
import styles from './ProductDetails.module.css';

export default function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { products } = useCatalog();
  const { product, state } = useProductBySlug(slug);

  const [selectedSize, setSelectedSize] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setSelectedSize('');
    setAdded(false);
  }, [slug]);

  const related = useMemo(() => {
    if (!product) return [];
    const genders = new Set(product.gender || []);
    return products
      .filter((p) => p.id !== product.id && (p.category === product.category || (p.gender || []).some((g) => genders.has(g))))
      .slice(0, 4);
  }, [product, products]);

  if (state === 'loading') {
    return (
      <main className={styles.page}>
        <div className="container">
          <Reveal>
            <div style={{ padding: '80px 0', textAlign: 'center' }}>
              <div className="section-title" style={{ marginBottom: 8 }}>Loading product…</div>
              <p style={{ color: 'var(--color-medium-gray)' }}>Fetching catalog details.</p>
            </div>
          </Reveal>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <div className="container">
        <Reveal>
          <div className={styles['not-found']}>
            <h2>Product not found</h2>
            <p style={{ color: 'var(--color-medium-gray)', margin: '8px 0 24px' }}>
              The product you are looking for doesn't exist.
            </p>
            <Link to="/shop" className="btn btn-primary">Back to Shop</Link>
          </div>
        </Reveal>
      </div>
    );
  }

  const addToCart = () => {
    if (!selectedSize) {
      alert('Please select a size');
      return;
    }
    addItem(product, selectedSize, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const buyNow = () => {
    if (!selectedSize) {
      alert('Please select a size');
      return;
    }
    addItem(product, selectedSize, 1);
    navigate('/checkout');
  };

  return (
    <main className={styles.page}>
      <div className="container">
        <Reveal>
          <div className={styles.breadcrumbs}>
            <Link to="/">Home</Link> &nbsp;/&nbsp;
            <Link to="/shop">Shop</Link> &nbsp;/&nbsp;
            <span style={{ color: 'var(--color-black)' }}>{product.name}</span>
          </div>
        </Reveal>

        <div className={styles.grid}>
          <Reveal delay={1}>
            <ProductGallery images={product.images} />
          </Reveal>
          <Reveal as="div" delay={2}>
            <div className={styles['info-category']}>
              {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
            </div>
            <h1 className={styles['info-name']}>{product.name}</h1>
            <div className={styles['info-prices']}>
              {product.oldPrice && (
                <span className={styles['info-old-price']}>฿{product.oldPrice.toLocaleString()}</span>
              )}
              <span className={styles['info-price']}>฿{product.price.toLocaleString()}</span>
            </div>
            <p className={styles['info-description']}>{product.description}</p>

            <div>
              <div className={styles['section-label']}>
                <span>Size</span>
                <Link to="/client-services#size-check" className={styles['size-check-link']}>Size Check</Link>
              </div>
              <div className={styles['options-row']}>
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    className={`${styles['option-btn']} ${s === selectedSize ? styles.active : ''}`}
                    onClick={() => setSelectedSize(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles['cta-row']}>
              <button
                className={`btn ${added ? 'btn-secondary' : 'btn-primary'}`}
                onClick={addToCart}
              >
                {added ? 'Added to Cart ✓' : 'Add to Cart'}
              </button>
              <button className="btn btn-secondary" onClick={buyNow}>
                Buy Now
              </button>
            </div>

            <div className={styles['accordion-section']}>
              <Accordion title="Description">
                <p>{product.description}</p>
              </Accordion>
              <Accordion title="Material">
                <p>{product.material}</p>
              </Accordion>
              <Accordion title="Size & Fit">
                <p>{product.sizeFit}</p>
              </Accordion>
              <Accordion title="Shipping">
                <p>{product.shipping}</p>
              </Accordion>
            </div>
          </Reveal>
        </div>

        {related.length > 0 && (
          <Reveal as="section" style={{ marginTop: 48 }} delay={1}>
            <h2 className={styles['related-title']}>You May Also Like</h2>
            <div className={styles['related-grid']}>
              {related.map((p, i) => (
                <Reveal key={p.id} delay={Math.min(i + 1, 4)}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </main>
  );
}
