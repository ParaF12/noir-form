import { Link, useParams } from 'react-router-dom';
import Reveal from '../../components/Reveal/Reveal';
import { useJournal, useArticleBySlug } from '../../context/JournalContext';
import styles from './JournalArticle.module.css';

function InstagramIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/>
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 3v12M7 8l5-5 5 5M6 14v5a2 2 0 002 2h8a2 2 0 002-2v-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export default function JournalArticle() {
  const { slug } = useParams();
  const { articles } = useJournal();
  const { article, state } = useArticleBySlug(slug);

  if (state === 'loading') {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <Reveal>
            <div style={{ padding: '80px 0', textAlign: 'center' }}>
              <h2 className={styles.notFoundTitle}>Loading story…</h2>
              <p className={styles.notFoundSub}>Fetching article details.</p>
            </div>
          </Reveal>
        </div>
      </main>
    );
  }

  if (!article) {
    return (
      <main className={styles.notFoundPage}>
        <Reveal>
          <h2 className={styles.notFoundTitle}>Article not found</h2>
          <p className={styles.notFoundSub}>
            The story you are looking for may have been moved.
          </p>
          <Link to="/journal" className={styles.notFoundBtn}>Back to Journal</Link>
        </Reveal>
      </main>
    );
  }

  const heroImg = article.heroImage || article.image;

  const related = articles
    .filter((a) => a.id !== article.id)
    .slice(0, 3);

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className={styles.page}>
      <Link to="/journal" className={styles.backFixed} aria-label="Back to Journal">
        <BackIcon />
      </Link>

      <div className={styles.hero}>
        <img src={heroImg} alt={article.title} className={styles.heroImg} />
      </div>

      <div className={styles.container}>
        <div className={styles.layout}>
          {/* ========== MAIN COLUMN ========== */}
          <div className={styles.mainCol}>
            <Reveal delay={1}>
              <div className={styles.headerBlock}>
                <span className={styles.categoryTag}>{article.category}</span>
                <h1 className={`${styles.title} ${styles.customUnderline}`}>
                  {article.title}
                </h1>

                <div className={styles.authorRow}>
                  <div className={styles.authorLeft}>
                    {article.author?.avatar && (
                      <img
                        src={article.author.avatar}
                        alt={article.author.name || ''}
                        className={styles.authorAvatar}
                      />
                    )}
                    <div className={styles.authorMeta}>
                      <span className={styles.authorName}>
                        {article.author?.name || 'Maison Editorial'}
                      </span>
                      <span className={styles.authorTitle}>
                        {article.author?.title || ''}
                      </span>
                    </div>
                  </div>
                  <div className={styles.authorRight}>
                    <button type="button" className={styles.iconBtn} aria-label="Save">
                      <InstagramIcon />
                    </button>
                    <button type="button" className={styles.iconBtn} aria-label="Share article">
                      <ShareIcon />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>

            <div className={styles.body}>
              {article.content.map((block, i) => {
                if (block.type === 'paragraph') {
                  return (
                    <Reveal as="p" key={i} delay={Math.min((i % 3) + 1, 3)} className={styles.paragraph}>
                      {block.text}
                    </Reveal>
                  );
                }
                if (block.type === 'heading') {
                  return (
                    <Reveal as="h2" key={i} delay={1} className={styles.heading}>
                      {block.text}
                    </Reveal>
                  );
                }
                if (block.type === 'figure' || block.type === 'image') {
                  return (
                    <Reveal as="figure" key={i} delay={1} className={styles.figure}>
                      <img src={block.image} alt={block.caption || ''} className={styles.figureImg} />
                      {block.caption && (
                        <figcaption className={styles.figureCap}>{block.caption}</figcaption>
                      )}
                    </Reveal>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <Reveal as="blockquote" key={i} delay={1} className={styles.quote}>
                      {block.text}
                    </Reveal>
                  );
                }
                return null;
              })}
            </div>

            {article.author && (
              <Reveal as="section" delay={2} className={styles.authorCard}>
                {article.author.avatar && (
                  <img
                    src={article.author.avatar}
                    alt={article.author.name}
                    className={styles.authorCardAvatar}
                  />
                )}
                <div className={styles.authorCardBody}>
                  <h3 className={styles.authorCardHeading}>About the author</h3>
                  <p className={styles.authorCardName}>{article.author.name}</p>
                  <p className={styles.authorCardBio}>{article.author.bio}</p>
                  <button type="button" className={styles.authorCardLink}>
                    {article.author.linkText || 'View All Articles'}
                  </button>
                </div>
              </Reveal>
            )}
          </div>

          {/* ========== SIDEBAR COLUMN ========== */}
          <aside className={styles.sideCol}>
            <Reveal delay={1}>
              <section className={styles.newsletter}>
                <h3 className={styles.newsletterTitle}>The Maison Dispatch</h3>
                <p className={styles.newsletterText}>
                  Curated editorial straight to your inbox. The definitive guide to contemporary luxury.
                </p>
                <div className={styles.newsletterForm}>
                  <input
                    type="email"
                    placeholder="Your email address"
                    className={styles.newsletterInput}
                    aria-label="Your email address"
                  />
                  <button type="button" className={styles.newsletterBtn}>
                    Subscribe
                  </button>
                </div>
              </section>
            </Reveal>

            <Reveal delay={2}>
              <section className={styles.related}>
                <h3 className={styles.relatedHeading}>Related Editorial</h3>
                <ul className={styles.relatedList}>
                  {related.map((a) => (
                    <li key={a.id} className={styles.relatedItem}>
                      <Link to={`/journal/${a.slug}`} className={styles.relatedLink}>
                        <div className={styles.relatedImgWrap}>
                          <img src={a.image} alt={a.title} className={styles.relatedImg} />
                        </div>
                        <div className={styles.relatedBody}>
                          <span className={styles.relatedTag}>{a.category}</span>
                          <h4 className={styles.relatedTitle}>{a.title}</h4>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>

            <Reveal delay={3}>
              <section className={styles.ig}>
                <h3 className={styles.igHeading}>Instagram / @maison</h3>
                <div className={styles.igGrid}>
                  <a
                    href="#"
                    aria-label="Instagram post 1"
                    className={styles.igItem}
                  >
                    <img
                      src={articles[1]?.image}
                      alt=""
                      className={styles.igImg}
                    />
                  </a>
                  <a
                    href="#"
                    aria-label="Instagram post 2"
                    className={styles.igItem}
                  >
                    <img
                      src={articles[3]?.image}
                      alt=""
                      className={styles.igImg}
                    />
                  </a>
                  <a
                    href="#"
                    aria-label="Instagram post 3"
                    className={styles.igItem}
                  >
                    <img
                      src={articles[5]?.image}
                      alt=""
                      className={styles.igImg}
                    />
                  </a>
                </div>
              </section>
            </Reveal>
          </aside>
        </div>
      </div>

      <button
        type="button"
        className={styles.toTop}
        onClick={scrollTop}
        aria-label="Back to top"
      >
        ↑ Back to top
      </button>
    </main>
  );
}
