import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, STORAGE_BASE_URL } from '../../services/api';
import { useConfirmModal } from '../../components/Admin/ConfirmModal';
import styles from './AdminSeasonsList.module.css';

function formatDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function firstPieceImg(pieces) {
  if (!Array.isArray(pieces) || pieces.length === 0) return null;
  for (const p of pieces) {
    if (p && p.img) return p.img;
  }
  return null;
}

function thumbSrc(src) {
  if (!src) return null;
  if (/^https?:\/\//.test(src)) return src;
  if (src.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
  if (src.startsWith('/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
  return `${STORAGE_BASE_URL}/${src}`;
}

export default function AdminSeasonsList() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, per_page: 25, current_page: 1, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [search, setSearch] = useState('');
  const { openConfirm } = useConfirmModal();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('s', search);
      params.set('per_page', String(perPage));
      if (page > 1) params.set('page', String(page));
      const res = await apiFetch(`/admin/seasons?${params.toString()}`);
      setRows(Array.isArray(res.data) ? res.data : []);
      setMeta(res.meta || { total: (res.data || []).length, per_page: perPage, current_page: page, last_page: 1 });
    } catch (e) {
      setError(e.message || 'Failed to load seasons');
    } finally {
      setLoading(false);
    }
  }, [search, perPage, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (s) => {
    const ok = await openConfirm({
      title: 'Delete season?',
      message: `Delete #${s.id} "${s.label}" — all ${(s.pieces || []).length} piece images will be deleted from storage too. This cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiFetch(`/admin/seasons/${s.id}`, { method: 'DELETE' });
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
          <div className="section-title" style={{ marginBottom: 8 }}>Season</div>
          <h1 className={styles.title}>Seasons <span className={styles.count}>({meta.total})</span></h1>
        </div>
        <div className={styles.actions}>
          <Link to="/admin/seasons/new" className="btn btn-primary">+ New season</Link>
        </div>
      </div>

      {error && (
        <div className={styles.banner} role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={load}>Retry</button>
        </div>
      )}

      <div className={styles.toolbar}>
        <input
          className={styles.toolSearch}
          placeholder="Search label or slug…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select
          className={styles.toolSelect}
          value={perPage}
          onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
        >
          {[10, 25, 50, 100].map((n) => (
            <option key={n} value={n}>{n} per page</option>
          ))}
        </select>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th style={{ width: 84 }}>Cover</th>
              <th>id</th>
              <th>label</th>
              <th>slug</th>
              <th>pieces</th>
              <th>order</th>
              <th>published</th>
              <th>updated</th>
              <th style={{ width: 100 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className={styles.empty}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={9} className={styles.empty}>No seasons yet. Create your first season above.</td></tr>
            ) : (
              rows.map((s) => (
                <tr key={s.id}>
                  <td>
                    {thumbSrc(firstPieceImg(s.pieces)) ? (
                      <img
                        src={thumbSrc(firstPieceImg(s.pieces))}
                        alt=""
                        className={styles.thumb}
                        loading="lazy"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <div className={styles.thumbPlaceholder} />
                    )}
                  </td>
                  <td className={styles.mono}>{s.id}</td>
                  <td className={styles.titleCol}>{s.label}</td>
                  <td className={styles.mono}>{s.slug}</td>
                  <td>{Array.isArray(s.pieces) ? s.pieces.length : 0}</td>
                  <td className={styles.mono}>{s.sort_order || 0}</td>
                  <td>
                    {s.is_published ? (
                      <span className={styles.pubOn}>PUBLISHED</span>
                    ) : (
                      <span className={styles.pubOff}>DRAFT</span>
                    )}
                  </td>
                  <td className={styles.mono}>{formatDate(s.updated_at)}</td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link to={`/admin/seasons/${s.id}/edit`} className={styles.rowLink}>Edit</Link>
                      <button
                        type="button"
                        className={styles.rowDelete}
                        onClick={() => handleDelete(s)}
                        aria-label={`Delete ${s.label}`}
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
