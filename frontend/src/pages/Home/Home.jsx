import { Link } from 'react-router-dom';
import ProductCard from '../../components/ProductCard/ProductCard';
import Newsletter from '../../components/Newsletter/Newsletter';
import Reveal from '../../components/Reveal/Reveal';
import { useCatalog } from '../../context/CatalogContext';
import { homeHero, editorialLeft } from '../../assets/images/home';
import styles from './Home.module.css';

export default function Home() {
  const { products, loading } = useCatalog();
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const newArrivals = products.filter((p) => p.newArrival).slice(0, 4);
  const showFeatured = !loading && featured.length > 0;
  const showNewArrivals = !loading && newArrivals.length > 0;
  return (
    <main>
      <section className={styles.hero}>
        <img src={homeHero} alt="Essential 2026 collection" className={styles['hero-image']} />
        <div className={styles['hero-overlay']} />
        <Reveal as="div" className={styles['hero-content']}>
          <h1 className={styles['hero-title']}>NOIR FORM</h1>
          <div className={styles['hero-tagline']}>Elite Apparel Provider Co.</div>
          <div className={styles['hero-sub-tagline']}>Based in Asia</div>
          <Link to="/shop" className="btn btn-primary">
            Shop Collection
          </Link>
        </Reveal>
      </section>

      {showFeatured && (
        <Reveal as="section" className="section-padding" delay={1}>
          <div className="container">
            <h2 className="section-title">Featured</h2>
            <div className={styles['section-grid']}>
              {featured.map((p, i) => (
                <Reveal key={p.id} delay={Math.min(i + 1, 4)}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      )}

      <Reveal as="section" className="section-padding" delay={1}>
        <div className="container">
          <div className={styles.editorial}>
            <Reveal className={styles['editorial-image-wrap']} delay={1}>
              <img src={editorialLeft} alt="The New Essential" className={styles['editorial-image']} />
            </Reveal>
            <Reveal className={styles['editorial-text']} delay={2}>
              <div className={styles['editorial-eyebrow']}>Editorial</div>
              <h2 className={styles['editorial-title']}>The New Essential</h2>
              <p className={styles['editorial-desc']}>
                Designed around simplicity, proportion and everyday movement.
                Pieces that work as hard as you do.
              </p>
              <Link to="/shop" className={styles['editorial-link']}>
                Explore Collection →
              </Link>
            </Reveal>
          </div>
        </div>
      </Reveal>

      {showNewArrivals && (
        <Reveal as="section" className="section-padding" delay={1}>
          <div className="container">
            <div className={styles['view-all']}>
              <h2 className="section-title" style={{ marginBottom: 0 }}>New Arrivals</h2>
              <Link to="/shop?cat=new-arrivals" className={styles['view-all-link']}>
                View All →
              </Link>
            </div>
            <div className={styles['section-grid']}>
              {newArrivals.map((p, i) => (
                <Reveal key={p.id} delay={Math.min(i + 1, 4)}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      )}

      <Reveal as="section" className={styles['brand-section']}>
        <h2 className={styles['brand-title']}>
          Less Noise.<br />Better Design.
        </h2>
        <p className={styles['brand-sub']}>Clothing designed with intention.</p>
      </Reveal>

      <Newsletter />
    </main>
  );
}
