import React, { useEffect, useMemo, useRef, useState } from 'react';
import Reveal from '../../components/Reveal/Reveal';
import { apiFetch, STORAGE_BASE_URL, fetchStaticData, keepImageUrl, shouldPreferStaticData } from '../../services/api';
import seasonFallbackImg from '../../assets/images/season-fallback.jpg';
import styles from './Season.module.css';

const FALLBACK_HERO = seasonFallbackImg;
const ITEMS_PER_PAGE = 9;

function toAbsoluteImage(src) {
  if (!src) return '';
  if (/^https?:\/\//.test(src)) return src;
  if (src.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
  if (src.startsWith('/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
  return src;
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 5v14M5 13l7 7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function CaretIcon({ open }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ transition: 'transform 0.2s ease', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
    >
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  );
}

export default function Season({ onOverlayChange }) {
  const [seasons, setSeasons] = useState([]);
  const [heroImgSrc, setHeroImgSrc] = useState(FALLBACK_HERO);
  const [loading, setLoading] = useState(true);
  const [activeSeasonId, setActiveSeasonId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryStartIndex, setGalleryStartIndex] = useState(0);

  const collectionRef = useRef(null);
  const galleryScrollerRef = useRef(null);
  const imageRefs = useRef([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    let active = true;

    const apply = (seasonsRes, constRes, mapImage) => {
      if (!active) return;
      const rawList = (seasonsRes?.data && Array.isArray(seasonsRes.data.data))
        ? seasonsRes.data.data
        : (Array.isArray(seasonsRes?.data) ? seasonsRes.data : (Array.isArray(seasonsRes) ? seasonsRes : []));
      const normalized = rawList.map((s) => ({
        id: s.id,
        label: String(s.label || '').toUpperCase(),
        pieces: Array.isArray(s.pieces)
          ? s.pieces.map((p) => ({ title: p?.title || '', img: mapImage(p?.img || '') }))
          : [],
      }));
      setSeasons(normalized);
      setActiveSeasonId(normalized.length > 0 ? normalized[normalized.length - 1].id : null);
      const hero = constRes?.data?.season?.hero_image;
      setHeroImgSrc(hero ? mapImage(hero) : FALLBACK_HERO);
    };

    (async () => {
      setLoading(true);
      try {
        if (shouldPreferStaticData()) {
          throw new Error('static');
        }
        const [seasonsRes, constRes] = await Promise.all([
          apiFetch('/seasons?per_page=96'),
          apiFetch('/config/constants'),
        ]);
        apply(seasonsRes, constRes, toAbsoluteImage);
      } catch {
        // API unreachable (e.g. static hosting) — fall back to the bundled snapshot.
        try {
          const [seasonsRes, constRes] = await Promise.all([
            fetchStaticData('seasons'),
            fetchStaticData('constants'),
          ]);
          apply(seasonsRes, constRes, keepImageUrl);
        } catch {
          if (active) {
            setSeasons([]);
            setActiveSeasonId(null);
            setHeroImgSrc(FALLBACK_HERO);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, []);

  const activeSeason = useMemo(() => {
    if (!seasons.length) return null;
    const found = seasons.find((s) => s.id === activeSeasonId);
    return found || seasons[seasons.length - 1];
  }, [seasons, activeSeasonId]);

  useEffect(() => {
    if (activeSeason && activeSeason.id !== activeSeasonId) {
      setActiveSeasonId(activeSeason.id);
    }
  }, [activeSeason, activeSeasonId]);

  const totalPages = activeSeason ? Math.max(1, Math.ceil(activeSeason.pieces.length / ITEMS_PER_PAGE)) : 1;

  const safePage = Math.min(currentPage, totalPages);
  const indexOfLastItem = safePage * ITEMS_PER_PAGE;
  const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
  const currentItems = activeSeason ? activeSeason.pieces.slice(indexOfFirstItem, indexOfLastItem) : [];

  const selectSeason = (seasonId) => {
    setActiveSeasonId(seasonId);
    setCurrentPage(1);
    setDropdownOpen(false);
  };

  const goToNextPage = () => {
    setCurrentPage((prev) => (prev % totalPages) + 1);
  };

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const onDoc = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [dropdownOpen]);

  const scrollToCollection = (e) => {
    e.preventDefault();
    if (collectionRef.current) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      collectionRef.current.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const openGallery = (index) => {
    setGalleryStartIndex(index);
    setGalleryOpen(true);
    if (typeof onOverlayChange === 'function') onOverlayChange(true);
  };

  const closeGallery = () => {
    setGalleryOpen(false);
    if (typeof onOverlayChange === 'function') onOverlayChange(false);
  };

  useEffect(() => {
    if (!galleryOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';

    imageRefs.current = new Array(currentItems.length).fill(null);

    const rafId = requestAnimationFrame(() => {
      const target = imageRefs.current[galleryStartIndex];
      if (target) {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'auto', block: 'start' });
      }
    });

    const onKey = (e) => {
      if (e.key === 'Escape') closeGallery();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
    };
  }, [galleryOpen, galleryStartIndex, currentItems.length]);

  const setImageRef = (index) => (el) => {
    imageRefs.current[index] = el;
  };

  const progressPercent = 100 / totalPages;
  const progressLeft = (safePage - 1) * progressPercent;

  return (
    <main className={`${styles.page}`}>

      <section className={styles.hero}>
        <img
          src={heroImgSrc}
          alt="Season Feature Image"
          className={styles.heroImg}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_HERO) e.currentTarget.src = FALLBACK_HERO;
          }}
        />
        <div className={styles.heroOverlay} />
      </section>

      <Reveal as="section" className={styles.ctaSection}>
        <button onClick={scrollToCollection} className={styles.ctaBtn}>
          Explore Collection
          <ArrowIcon />
        </button>
      </Reveal>

      <section id="collection" ref={collectionRef} className={styles.collection}>
        <div className={styles.collectionInner}>
          <div className={styles.collectionHeader}>
            {loading ? (
              <div className={styles.seasonDropdownBtn}>
                <span className={styles.collectionEyebrow}>Loading…</span>
              </div>
            ) : !activeSeason ? (
              <div className={styles.seasonDropdownBtn}>
                <span className={styles.collectionEyebrow}>NO SEASONS YET</span>
              </div>
            ) : (
              <div className={styles.seasonDropdownWrap} ref={dropdownRef}>
                <button
                  type="button"
                  className={styles.seasonDropdownBtn}
                  onClick={() => setDropdownOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={dropdownOpen}
                  aria-label={`Current season is ${activeSeason.label}, click to change season`}
                >
                  <span className={styles.collectionEyebrow}>{activeSeason.label}</span>
                  <CaretIcon open={dropdownOpen} />
                </button>
                {dropdownOpen && (
                  <ul className={styles.seasonDropdownMenu} role="listbox" aria-label="Select season">
                    {[...seasons].sort((a, b) => b.id - a.id).map((season) => (
                      <li key={season.id} role="option" aria-selected={season.id === activeSeasonId}>
                        <button
                          type="button"
                          className={`${styles.seasonDropdownItem} ${season.id === activeSeasonId ? styles.seasonDropdownItemActive : ''}`}
                          onClick={() => selectSeason(season.id)}
                        >
                          {season.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className={styles.pagination} role="navigation" aria-label="Image pagination">
              {activeSeason && Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={`${activeSeasonId}-pg-${page}`}
                  type="button"
                  className={`${styles.pageBtn} ${page === safePage ? styles.pageBtnActive : ''}`}
                  onClick={() => setCurrentPage(page)}
                  aria-current={page === safePage ? 'page' : undefined}
                  aria-label={page === safePage ? `Current page is ${page} of ${totalPages}` : `Go to page ${page}`}
                >
                  {page}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className={styles.emptyState}>Loading collection…</div>
          ) : !activeSeason ? (
            <div className={styles.emptyState}>No collections available yet. Please check back soon.</div>
          ) : currentItems.length === 0 ? (
            <div className={styles.emptyState}>{activeSeason.label} has no pieces yet.</div>
          ) : (
            <div className={styles.grid}>
              {currentItems.map((p, i) => (
                <Reveal key={`${activeSeasonId}-${safePage}-${i}`} delay={(i % 3) + 1}>
                  <article
                    className={styles.pieceCard}
                    onClick={() => openGallery(i)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openGallery(i); }}
                  >
                    <div className={styles.pieceImgWrap}>
                      <img src={p.img} alt={p.title} className={styles.pieceImg} />
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}

          {activeSeason && (
            <div className={styles.sectionDivider}>
              <div
                className={styles.dividerTrack}
                onClick={goToNextPage}
                role="button"
                aria-label={`Next page, page ${safePage} of ${totalPages}`}
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') goToNextPage(); }}
              >
                <div
                  className={styles.dividerProgress}
                  style={{
                    width: `${progressPercent}%`,
                    left: `${progressLeft}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {galleryOpen && (
        <div
          className={styles.galleryOverlay}
          onClick={closeGallery}
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen image gallery"
        >
          <button
            className={styles.galleryClose}
            onClick={(e) => { e.stopPropagation(); closeGallery(); }}
            aria-label="Close gallery"
          >
            <CloseIcon />
          </button>

          <div
            className={styles.galleryScroller}
            ref={galleryScrollerRef}
            onClick={(e) => e.stopPropagation()}
          >
            {currentItems.map((p, i) => (
              <div
                key={`g-${activeSeasonId}-${safePage}-${i}`}
                className={styles.gallerySlide}
                ref={setImageRef(i)}
              >
                <img
                  src={p.img}
                  alt={p.title}
                  className={styles.galleryImage}
                  draggable={false}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
