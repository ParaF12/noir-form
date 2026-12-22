import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import styles from './AdminOrdersList.module.css';

function baht(n) {
  return `฿ ${Number(n || 0).toLocaleString('en-US')}`;
}

function formatDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function statusClass(s) {
  return (s || '').replace(/_/g, '-');
}

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending_payment', label: 'Pending payment' },
  { value: 'paid', label: 'Paid' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminOrdersList() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const initialStatus = params.get('status') || '';

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, per_page: 15, current_page: 1, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      qs.set('per_page', '15');
      if (status) qs.set('status', status);
      if (search) qs.set('search', search);
      if (dateFrom) qs.set('date_from', dateFrom);
      if (dateTo) qs.set('date_to', dateTo);
      if (page > 1) qs.set('page', String(page));
      const res = await apiFetch(`/admin/orders?${qs.toString()}`);
      setRows(Array.isArray(res.data) ? res.data : []);
      setMeta(res.meta || { total: (res.data || []).length, per_page: 15, current_page: page, last_page: 1 });
    } catch (e) {
      setError(e.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [status, search, dateFrom, dateTo, page]);

  useEffect(() => {
    load();
  }, [load]);

  const submitFilters = (e) => {
    e.preventDefault();
    setPage(1);
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>Checkout</div>
          <h1 className={styles.title}>Orders <span className={styles.count}>({meta.total})</span></h1>
        </div>
        <div className={styles.topMeta}>
          {initialStatus && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setStatus('');
                setPage(1);
                navigate('/admin/orders', { replace: true });
              }}
            >
              Clear "{initialStatus.replace(/_/g, ' ')}" filter
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className={styles.banner} role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={load}>Retry</button>
        </div>
      )}

      <form className={styles.toolbar} onSubmit={submitFilters}>
        <select
          className={styles.toolSelect}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Search order # or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className={styles.datePair}>
          <span>From</span>
          <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
        </label>
        <label className={styles.datePair}>
          <span>To</span>
          <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
        </label>
        <button type="submit" className="btn btn-primary">Apply</button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setStatus('');
            setSearch('');
            setDateFrom('');
            setDateTo('');
            setPage(1);
            navigate('/admin/orders', { replace: true });
          }}
        >
          Reset
        </button>
      </form>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Status</th>
              <th>Subtotal</th>
              <th>Shipping</th>
              <th>Total</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className={styles.empty}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={8} className={styles.empty}>No orders match the current filters.</td></tr>
            ) : (
              rows.map((o) => (
                <tr key={o.order_number || o.id}>
                  <td>
                    <Link to={`/admin/orders/${o.order_number}`} className={styles.orderLink}>
                      {o.order_number}
                    </Link>
                  </td>
                  <td>
                    <div className={styles.emailLine}>{o.email || '—'}</div>
                    <div className={styles.nameLine}>
                      {o.ship_first_name || o.bill_first_name
                        ? `${o.ship_first_name || o.bill_first_name || ''} ${o.ship_last_name || o.bill_last_name || ''}`.trim()
                        : '—'}
                    </div>
                  </td>
                  <td>
                    <span className={`${styles.badge} ${styles[`badge-${statusClass(o.status)}`] || ''}`}>
                      {(o.status || '').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className={styles.mono}>{baht(o.subtotal)}</td>
                  <td className={styles.mono}>{baht(o.shipping)}</td>
                  <td className={styles.mono + ' ' + styles.totalBold}>{baht(o.total)}</td>
                  <td className={styles.mono}>{formatDate(o.created_at)}</td>
                  <td>
                    <Link to={`/admin/orders/${o.order_number}`} className={styles.rowLink}>Open →</Link>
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
