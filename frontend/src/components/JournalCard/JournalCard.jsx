import { Link } from 'react-router-dom';
import styles from './JournalCard.module.css';

export default function JournalCard({ article, featured = false }) {
  return (
    <Link
      to={`/journal/${article.slug}`}
      className={`${styles.card} ${featured ? styles.featured : ''}`}
    >
      <div className={styles['image-wrap']}>
        <img src={article.image} alt={article.title} className={styles.image} loading="lazy" />
      </div>
      <div className={styles.meta}>
        <span>{article.category}</span>
        <span>·</span>
        <span>{article.date}</span>
      </div>
      <h3 className={styles.title}>{article.title}</h3>
      <span className={styles['read-more']}>
        Read Article →
      </span>
    </Link>
  );
}
