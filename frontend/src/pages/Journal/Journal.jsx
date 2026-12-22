import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../../components/Reveal/Reveal';
import { useJournal } from '../../context/JournalContext';
import styles from './Journal.module.css';
import journalFallback1 from '../../assets/images/journal-fallback-1.jpg';
import journalFallback2 from '../../assets/images/journal-fallback-2.jpg';
import journalFallback3 from '../../assets/images/journal-fallback-3.jpg';
import journalFallback4 from '../../assets/images/journal-fallback-4.jpg';
import journalFallback5 from '../../assets/images/journal-fallback-5.jpg';

const FALLBACK_POOL = [
  journalFallback1,
  journalFallback2,
  journalFallback3,
  journalFallback4,
  journalFallback5,
];

function ArrowIcon({ className }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="7 7 17 7 17 17" />
    </svg>
  );
}

function Meta({ category, date, readTime }) {
  return (
    <div className={styles.cardMeta}>
      {category && (
        <span className={styles.cardMetaItem}>{category.toUpperCase()}</span>
      )}
      {category && date && <span className={styles.cardMetaDot}>·</span>}
      {date && <span className={styles.cardMetaItem}>{date.toUpperCase()}</span>}
      {(category || date) && readTime && <span className={styles.cardMetaDot}>·</span>}
      {readTime && <span className={styles.cardMetaItem}>{readTime.toUpperCase()}</span>}
    </div>
  );
}

function useImageFallbackChain(primarySrc) {
  const chain = useMemo(() => {
    const arr = [primarySrc, ...FALLBACK_POOL];
    return [...new Set(arr)];
  }, [primarySrc]);
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [primarySrc]);
  const onError = () =>
    setIdx((i) => (i + 1 < chain.length ? i + 1 : i));
  return { src: chain[idx], onError };
}

function JournalImage({ src, alt, className, loading }) {
  const { src: safeSrc, onError } = useImageFallbackChain(src);
  return (
    <img
      src={safeSrc}
      alt={alt}
      className={className}
      loading={loading}
      onError={onError}
    />
  );
}

const INITIAL_VISIBLE = 5;
const LOAD_STEP = 4;

export default function Journal() {
  const { articles, loading, categories } = useJournal();
  const [activeCatIdx, setActiveCatIdx] = useState(0);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const featuredArticle = useMemo(
    () => articles.find((a) => a.featured) || articles[0] || null,
    [articles]
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [activeCatIdx, articles.length]);

  const filtered = useMemo(() => {
    const cat = categories[activeCatIdx] || 'All';
    const base = articles.filter((a) => a.id !== featuredArticle?.id);
    if (cat === 'All') return base;
    return base.filter((a) => a.category === cat);
  }, [activeCatIdx, featuredArticle, articles, categories]);

  const gridItems = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  const heroPrimary =
    (featuredArticle && (featuredArticle.heroImage || featuredArticle.image)) ||
    FALLBACK_POOL[0];
  const { src: heroSrc, onError: onHeroError } = useImageFallbackChain(heroPrimary);

  return (
    <main className={styles.page}>
      {/* =============== HERO =============== */}
      {!loading && featuredArticle && (
        <section className={styles.hero}>
          <img
            src={heroSrc}
            alt={featuredArticle.title}
            className={styles.heroImage}
            onError={onHeroError}
          />
          <div className={styles.heroOverlay} />
          <div className={styles.heroContent}>
            <Reveal delay={1}>
              <div className={styles.heroEyebrow}>
                <span>NOIR FORM</span>
                <span className={styles.heroEyebrowDiv}> / </span>
                <span>The Journal</span>
                <span className={styles.heroEyebrowDiv}> / </span>
                <span>Volume 02 · Autumn 2026</span>
              </div>
            </Reveal>
            <Reveal delay={2}>
              <h1 className={styles.heroTitle}>{featuredArticle.title}</h1>
            </Reveal>
            <Reveal delay={3}>
              <p className={styles.heroSubtitle}>
                The definitive record of the studio&apos;s collections, working process,
                and the cultural currents that shape each season.
              </p>
            </Reveal>
            <Reveal delay={4}>
              <div className={styles.heroMetaRow}>
                <Meta
                  category={featuredArticle.category}
                  date={featuredArticle.date}
                  readTime={`${Math.round(
                    (featuredArticle.content?.length ?? 8) * 1.2
                  )} min read`}
                />
                <Link to={`/journal/${featuredArticle.slug}`} className={styles.heroCta}>
                  <span>Read Feature</span>
                  <ArrowIcon className={styles.heroCtaIcon} />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* =============== CATEGORY ROW + FILTER =============== */}
      <section className={`container ${styles.filterSection}`}>
        <div className={styles.filterRow}>
          <h2 className={styles.sectionTitle}>Stories</h2>
          <nav className={styles.filterPills} aria-label="Journal categories">
            {categories.map((c, i) => (
              <button
                type="button"
                key={c}
                onClick={() => setActiveCatIdx(i)}
                className={`${styles.filterPill} ${
                  i === activeCatIdx ? styles.active : ''
                }`}
                aria-pressed={i === activeCatIdx}
              >
                {c}
              </button>
            ))}
          </nav>
        </div>
        <hr className={styles.hairline} />
      </section>

      {/* =============== FEATURED LATEST 1 STORY LARGE =============== */}
      {gridItems[0] && (
        <section className={`container ${styles.latestSection}`}>
          <Reveal delay={1}>
            <Link to={`/journal/${gridItems[0].slug}`} className={styles.latestCard}>
              <div className={styles.latestImageWrap}>
                <JournalImage
                  src={gridItems[0].image}
                  alt={gridItems[0].title}
                  className={styles.latestImage}
                  loading="lazy"
                />
              </div>
              <div className={styles.latestContent}>
                <Meta
                  category={gridItems[0].category}
                  date={gridItems[0].date}
                  readTime={`${Math.round(
                    (gridItems[0].content?.length ?? 6) * 1.2
                  )} min read`}
                />
                <h3 className={styles.latestTitle}>{gridItems[0].title}</h3>
                <p className={styles.latestExcerpt}>{gridItems[0].excerpt}</p>
                <div className={styles.readRow}>
                  <span className={styles.readStory}>Read Story</span>
                  <ArrowIcon className={styles.readIcon} />
                </div>
              </div>
            </Link>
          </Reveal>
          <hr className={styles.hairline} />
        </section>
      )}

      {/* =============== 3 COL GRID OF REMAINING =============== */}
      <section className={`container ${styles.gridSection}`}>
        <div className={styles.grid}>
          {gridItems.slice(1).map((a, i) => (
            <Reveal
              key={a.id}
              as="article"
              className={styles.gridCard}
              delay={(i % 3) + 1}
            >
              <Link to={`/journal/${a.slug}`} className={styles.gridLink}>
                <div className={styles.gridImageWrap}>
                  <JournalImage
                    src={a.image}
                    alt={a.title}
                    className={styles.gridImage}
                    loading="lazy"
                  />
                </div>
                <div className={styles.gridContent}>
                  <Meta
                    category={a.category}
                    date={a.date}
                    readTime={`${Math.round(
                      (a.content?.length ?? 5) * 1.2
                    )} min read`}
                  />
                  <h3 className={styles.gridTitle}>{a.title}</h3>
                  <p className={styles.gridExcerpt}>{a.excerpt}</p>
                  <div className={styles.readRowSmall}>
                    <span className={styles.readStorySmall}>Read</span>
                    <ArrowIcon className={styles.readIconSmall} />
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* =============== LOAD MORE =============== */}
      {hasMore && (
        <section className={`container ${styles.loadMoreSection}`}>
          <hr className={styles.hairline} />
          <button
            type="button"
            className={styles.loadMore}
            onClick={() => setVisibleCount((v) => v + LOAD_STEP)}
          >
            Load More Stories
            <ArrowIcon className={styles.loadMoreIcon} />
          </button>
        </section>
      )}
    </main>
  );
}
