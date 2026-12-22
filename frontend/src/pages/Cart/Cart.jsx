import { Link, useNavigate } from 'react-router-dom';
import ProductCard from '../../components/ProductCard/ProductCard';
import Reveal from '../../components/Reveal/Reveal';
import { useCart } from '../../context/CartContext';
import { useCatalog } from '../../context/CatalogContext';
import styles from './Cart.module.css';

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, shipping, total } = useCart();
  const { products, loading } = useCatalog();
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <main className={`${styles.page} container`}>
        <Reveal delay={1}>
          <div className={styles.empty}>
            <div className={styles['empty-title']}>Your Cart is Empty</div>
            <p className={styles['empty-desc']}>
              There are currently no items in your cart.
            </p>
            <Link to="/shop" className="btn btn-primary">Continue Shopping</Link>
          </div>
        </Reveal>
        {!loading && featured.length > 0 && (
          <Reveal as="div" className={styles['featured-section']} delay={2}>
            <h2 className="section-title">Featured Collection</h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '32px 24px',
              }}
              className="related-grid-wrap"
            >
              {featured.map((p, i) => (
                <Reveal key={p.id} delay={Math.min(i + 1, 4)}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </Reveal>
        )}
        <style>{`
          @media (max-width: 1024px) {
            .related-grid-wrap { grid-template-columns: repeat(2, 1fr) !important; gap: 24px 14px !important; }
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className={`${styles.page} container`}>
      <div className={styles.grid}>
        <Reveal as="div" delay={1}>
          <div className={styles.items}>
            {items.map((item) => (
              <div key={item.id} className={styles.item}>
                <Link to={`/product/${item.slug}`} className={styles['item-image-wrap']}>
                  <img src={item.image} alt={item.name} className={styles['item-image']} />
                </Link>
                <div>
                  <div className={styles['item-category']}>
                    {item.category || 'Clothing'}
                  </div>
                  <Link to={`/product/${item.slug}`}>
                    <div className={styles['item-name']}>{item.name}</div>
                  </Link>
                  <div className={styles['item-meta']}>Size: {item.size}</div>
                  <div className={styles['qty-wrap']}>
                    <button
                      className={styles['qty-btn']}
                      aria-label="Decrease"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      −
                    </button>
                    <span className={styles['qty-num']}>{item.quantity}</span>
                    <button
                      className={styles['qty-btn']}
                      aria-label="Increase"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className={styles['item-right']}>
                  <div className={styles['item-price']}>
                    ฿{(item.price * item.quantity).toLocaleString()}
                  </div>
                  <button
                    className={styles['remove-btn']}
                    onClick={() => removeItem(item.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal as="aside" className={styles.summary} delay={2}>
          <div className={styles['summary-title']}>Order Summary</div>
          <div className={styles['summary-row']}>
            <span>Subtotal</span>
            <span>฿{subtotal.toLocaleString()}</span>
          </div>
          <div className={styles['summary-row']}>
            <span>Shipping</span>
            <span>{shipping === 0 ? 'Free' : `฿${shipping.toLocaleString()}`}</span>
          </div>
          <div className={`${styles['summary-row']} ${styles['label-lg']}`}>
            <span>Total</span>
            <span>฿{total.toLocaleString()}</span>
          </div>
          <button
            className="btn btn-primary btn-block"
            onClick={() => navigate('/checkout')}
          >
            Checkout
          </button>
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Link
              to="/shop"
              style={{ fontSize: 12, color: 'var(--color-dark-gray)', textDecoration: 'underline' }}
            >
              Continue Shopping
            </Link>
          </div>
        </Reveal>
      </div>
    </main>
  );
}
