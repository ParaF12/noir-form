import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, STORAGE_BASE_URL } from '../../services/api';
import { useConfirmModal } from '../../components/Admin/ConfirmModal';
import styles from './AdminArticlesList.module.css';

function thumbSrc(cover, hero) {
  const first = cover || hero || null;
  if (!first) return null;
  if (/^https?:\/\//.test(first)) return first;
  if (first.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${first}`;
  if (first.startsWith('img/') || first.endsWith('.png') || first.endsWith('.jpg') || first.endsWith('.webp')) {
    if (first.startsWith('/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${first}`;
    return `${STORAGE_BASE_URL}/${first}`;
  }
  return first;
}

function formatDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminArticlesList() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, per_page: 12, current_page: 1, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('');
  const [featured, setFeatured] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const [categories, setCategories] = useState([]);
  const { openConfirm } = useConfirmModal();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!categories.length) {
        const cfg = await apiFetch('/config/constants');
        const cats = cfg?.data?.article_categories || [];
        setCategories(Array.isArray(cats) ? cats : []);
      }
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (featured) params.set('featured', featured);
      params.set('per_page', String(perPage));
      if (page > 1) params.set('page', String(page));
      const res = await apiFetch(`/admin/articles?${params.toString()}`);
      setRows(Array.isArray(res.data) ? res.data : []);
      setMeta(res.meta || { total: (res.data || []).length, per_page: perPage, current_page: page, last_page: 1 });
    } catch (e) {
      setError(e.message || 'Failed to load articles');
    } finally {
      setLoading(false);
    }
  }, [categories, category, featured, perPage, page]);

  useEffect(() => {
    load();
  }, [load]);

  const excerptPreview = useMemo(
    () => (s) => (s && s.length > 96 ? `${s.slice(0, 96)}…` : s || '—'),
    []
  );

  const handleDelete = async (a) => {
    const ok = await openConfirm({
      title: 'Delete article?',
      message: `Delete #${a.id} "${a.title}" — this is permanent and cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiFetch(`/admin/articles/${a.id}`, { method: 'DELETE' });
    } catch (e) {
      setError(e.message || 'Delete failed');
      return;
    }
    await load();
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>Journal</div>
          <h1 className={styles.title}>Articles <span className={styles.count}>({meta.total})</span></h1>
        </div>
        <div className={styles.actions}>
          <Link to="/admin/articles/new" className="btn btn-primary">+ New article</Link>
        </div>
      </div>

      {error && (
        <div className={styles.banner} role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={load}>Retry</button>
        </div>
      )}

      <div className={styles.toolbar}>
        <select
          className={styles.toolSelect}
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className={styles.toolSelect}
          value={featured}
          onChange={(e) => {
            setFeatured(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Featured: any</option>
          <option value="1">Featured only</option>
          <option value="0">Not featured</option>
        </select>
        <select
          className={styles.toolSelect}
          value={perPage}
          onChange={(e) => {
            setPerPage(Number(e.target.value));
            setPage(1);
          }}
        >
          {[12, 24, 48].map((n) => (
            <option key={n} value={n}>{n} per page</option>
          ))}
        </select>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th style={{ width: 80 }}>Cover</th>
              <th>id</th>
              <th>title</th>
              <th>slug</th>
              <th>category</th>
              <th>excerpt</th>
              <th>featured</th>
              <th>published</th>
              <th style={{ width: 96 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className={styles.empty}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={9} className={styles.empty}>No articles found.</td></tr>
            ) : (
              rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    {thumbSrc(a.cover_image, a.hero_image) ? (
                      <img
                        src={thumbSrc(a.cover_image, a.hero_image)}
                        alt=""
                        className={styles.thumb}
                        loading="lazy"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <div className={styles.thumbPlaceholder} />
                    )}
                  </td>
                  <td className={styles.mono}>{a.id}</td>
                  <td className={styles.titleCol}>{a.title}</td>
                  <td className={styles.mono}>{a.slug}</td>
                  <td className={styles.tag}>{a.category}</td>
                  <td className={styles.excerpt}>{excerptPreview(a.excerpt)}</td>
                  <td>
                    {a.featured ? (
                      <span className={styles.featuredOn}>FEATURED</span>
                    ) : (
                      <span className={styles.featuredOff}>—</span>
                    )}
                  </td>
                  <td className={styles.mono}>{formatDate(a.published_at)}</td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link to={`/admin/articles/${a.id}/edit`} className={styles.rowLink}>Edit</Link>
                      <button
                        type="button"
                        className={styles.rowDelete}
                        onClick={() => handleDelete(a)}
                        aria-label={`Delete ${a.title}`}
                      >
                        Del
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.pager}>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={meta.current_page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          ← Prev
        </button>
        <span className={styles.pagerMeta}>
          page {meta.current_page} / {meta.last_page || 1} · total {meta.total}
        </span>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={(meta.current_page || 1) >= (meta.last_page || 1) || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
