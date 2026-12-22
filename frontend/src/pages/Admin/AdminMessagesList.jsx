import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import styles from './AdminMessagesList.module.css';

const READ_OPTIONS = [
  { value: '', label: 'All messages' },
  { value: '0', label: 'Unread only' },
  { value: '1', label: 'Read only' },
];

function dt(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminMessagesList() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [search, setSearch] = useState('');
  const [read, setRead] = useState('');
  const [banner, setBanner] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setBanner(null);
    try {
      const params = new URLSearchParams();
      if (page) params.set('page', String(page));
      if (perPage) params.set('per_page', String(perPage));
      if (search.trim()) params.set('search', search.trim());
      if (read !== '') params.set('read', read);
      const qs = params.toString();
      const res = await apiFetch(`/admin/messages${qs ? `?${qs}` : ''}`);
      const d = res?.data || res;
      setRows(Array.isArray(d?.messages || d?.data) ? (d.messages || d.data) : []);
      setMeta({
        current_page: Number(d?.meta?.current_page || d?.current_page || 1),
        last_page: Number(d?.meta?.last_page || d?.last_page || 1),
        total: Number(d?.meta?.total ?? d?.total ?? 0),
        per_page: Number(d?.meta?.per_page || d?.per_page || perPage),
      });
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load messages' });
    } finally {
      setLoading(false);
    }
  }, [page, perPage, search, read]);

  useEffect(() => {
    load();
  }, [load]);

  const resetAll = () => {
    setPage(1);
    setSearch('');
    setRead('');
  };

  const applyFilters = (e) => {
    e.preventDefault();
    setPage(1);
  };

  const unreadCount = rows.filter((m) => !m.read_at).length;

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>Inbox</div>
          <h1 className={styles.title}>
            Messages <span className={styles.count}>{meta.total || 0}</span>
          </h1>
        </div>
      </div>

      {banner && (
        <div className={styles.banner} role="alert">
          {banner.text}
        </div>
      )}

      <form onSubmit={applyFilters} className={styles.toolbar}>
        <div className={styles.toolPair}>
          <label className={styles.toolLabel} htmlFor="read">Status</label>
          <select
            id="read"
            value={read}
            onChange={(e) => setRead(e.target.value)}
            className={`form-input ${styles.toolSelect}`}
          >
            {READ_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className={styles.toolPair} style={{ flex: 1, minWidth: 220 }}>
          <label className={styles.toolLabel} htmlFor="search">Search</label>
          <input
            id="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email, subject, body…"
            className={`form-input ${styles.searchInput}`}
          />
        </div>

        <div className={styles.toolPair}>
          <label className={styles.toolLabel} htmlFor="perPage">Per page</label>
          <select
            id="perPage"
            value={perPage}
            onChange={(e) => setPerPage(Number(e.target.value))}
            className={`form-input ${styles.toolSelect}`}
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <div className={styles.toolBtns}>
          <button type="submit" className="btn btn-primary">Apply</button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={(e) => {
              e.preventDefault();
              resetAll();
            }}
          >
            Reset
          </button>
        </div>
      </form>

      <div className={styles.inboxSummary}>
        {unreadCount > 0 && (
          <span className={styles.unreadPill}>
            {unreadCount} unread
          </span>
        )}
      </div>

      {loading ? (
        <div className={styles.loading}>Loading messages…</div>
      ) : rows.length === 0 ? (
        <div className={styles.emptyCard}>
          <div className={styles.emptyTitle}>No messages</div>
          <div className={styles.emptySub}>Messages sent via the public contact form will appear here.</div>
        </div>
      ) : (
        <>
          <div className={styles.list}>
            {rows.map((m) => {
            const unread = !m.read_at;
            return (
              <Link
                key={m.id || m.reference}
                to={`/admin/messages/${m.reference || m.ref || m.id}`}
                className={`${styles.item} ${unread ? styles.itemUnread : ''}`}
              >
                <div className={styles.itemLeft}>
                  <div className={styles.itemDotRow}>
                    {unread && <span className={styles.dot} aria-hidden />}
                    <div className={styles.itemRef}>{m.reference || m.ref || `MSG-${m.id}`}</div>
                  </div>
                  <div className={styles.itemSender}>
                    <strong className={styles.itemName}>
                      {(m.first_name || m.last_name)
                        ? `${m.first_name || ''} ${m.last_name || ''}`.trim()
                        : m.name || '(no name)'}
                    </strong>
                    <span className={styles.itemEmail}>{m.email || ''}</span>
                  </div>
                  <div className={styles.itemSubject}>{m.subject || '(no subject)'}</div>
                </div>
                <div className={styles.itemRight}>
                  <div className={styles.itemDate}>{dt(m.created_at)}</div>
                  <div className={styles.itemOpen}>Open →</div>
                </div>
              </Link>
            );
          })}
          </div>

          <div className={styles.pager}>
            <span className={styles.pagerMeta}>
            Page {meta.current_page} of {meta.last_page} · {meta.total} total
            </span>
            <div className={styles.pagerBtns}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Prev
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((p) => Math.min(meta.last_page || 1, p + 1))}
              >
                Next →
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
