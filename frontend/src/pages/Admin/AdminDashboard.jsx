import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import styles from './AdminDashboard.module.css';

function baht(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '฿ 0';
  return `฿ ${Number(n).toLocaleString('en-US')}`;
}

function formatDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function Badge({ status }) {
  const s = String(status || '').replace(/_/g, ' ');
  return (
    <span className={`${styles.badge} ${styles[`badge-${String(status || '').replace(/_/g, '-')}`] || ''}`}>
      {s}
    </span>
  );
}

function Skeleton({ count = 4 }) {
  return (
    <div className={styles.tiles}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={styles.tile}>
          <div className={styles.tileLabel} style={{ height: 12, width: 96, background: 'var(--color-light-gray)', display: 'inline-block' }} />
          <div className={styles.tileValue} style={{ height: 40, width: 100, marginTop: 12, background: 'var(--color-light-gray)' }} />
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [state, setState] = useState({
    products: null,
    articles: null,
    orders: null,
    ordersPending: null,
    messagesUnread: null,
    recentOrders: [],
    recentMessages: [],
    error: null,
  });
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    setState((s) => ({ ...s, error: null }));
    try {
      const [productsRes, articlesRes, ordersRes, ordersPendingRes, messagesUnreadRes, recentOrdersRes, recentMessagesRes] = await Promise.all([
        apiFetch('/admin/products?per_page=1'),
        apiFetch('/admin/articles?per_page=1'),
        apiFetch('/admin/orders?per_page=1'),
        apiFetch('/admin/orders?status=pending_payment&per_page=1'),
        apiFetch('/admin/messages?read=0&per_page=1'),
        apiFetch('/admin/orders?per_page=5'),
        apiFetch('/admin/messages?read=0&per_page=3'),
      ]);
      setState({
        products: productsRes.meta?.total ?? null,
        articles: articlesRes.meta?.total ?? null,
        orders: ordersRes.meta?.total ?? null,
        ordersPending: ordersPendingRes.meta?.total ?? null,
        messagesUnread: messagesUnreadRes.meta?.total ?? null,
        recentOrders: Array.isArray(recentOrdersRes.data) ? recentOrdersRes.data : [],
        recentMessages: Array.isArray(recentMessagesRes.data) ? recentMessagesRes.data : [],
        error: null,
      });
    } catch (e) {
      setState((s) => ({ ...s, error: e.message || 'Failed to load dashboard' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>Dashboard</div>
          <h1 className={styles.title}>Overview</h1>
        </div>
        <div className={styles.actions}>
          <button type="button" className="btn btn-secondary" onClick={loadAll} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      {state.error && (
        <div className={styles.banner} role="alert">
          <span>{state.error}</span>
          <button type="button" className={`btn btn-secondary ${styles.retryBtn}`} onClick={loadAll}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <Skeleton count={4} />
      ) : (
        <div className={styles.tiles}>
          <div className={styles.tile}>
            <div className={styles.tileLabel}>Products</div>
            <div className={styles.tileValue}>{state.products ?? '—'}</div>
            <div className={styles.tileSub}>total catalogue</div>
          </div>
          <div className={styles.tile}>
            <div className={styles.tileLabel}>Articles</div>
            <div className={styles.tileValue}>{state.articles ?? '—'}</div>
            <div className={styles.tileSub}>journal entries</div>
          </div>
          <div className={styles.tile}>
            <div className={styles.tileLabel}>Orders</div>
            <div className={styles.tileValue}>{state.orders ?? '—'}</div>
            <div className={styles.tileSub}>
              pending payment:{' '}
              <Link to="/admin/orders?status=pending_payment" className={styles.subLink}>
                {state.ordersPending ?? '—'}
              </Link>
            </div>
          </div>
          <div className={styles.tile}>
            <div className={styles.tileLabel}>Unread messages</div>
            <div className={styles.tileValue}>{state.messagesUnread ?? '—'}</div>
            <div className={styles.tileSub}>
              <Link to="/admin/messages?read=0" className={styles.subLink}>
                open inbox →
              </Link>
            </div>
          </div>
        </div>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Recent orders</h2>
          <Link to="/admin/orders" className={styles.seeAll}>
            View all →
          </Link>
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Status</th>
                <th scope="col">Total</th>
                <th scope="col">Created</th>
              </tr>
            </thead>
            <tbody>
              {state.recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles.empty}>
                    No orders yet — once a customer checks out, it appears here.
                  </td>
                </tr>
              ) : (
                state.recentOrders.map((o, i) => (
                  <tr key={o.id || o.order_number || i}>
                    <td className={styles.mono}>{i + 1}</td>
                    <td>
                      <Link to={`/admin/orders/${o.order_number}`} className={styles.orderLink}>
                        {o.order_number}
                      </Link>
                    </td>
                    <td>
                      <div className={styles.emailLine}>{o.email}</div>
                      <div className={styles.nameLine}>
                        {o.ship_first_name || o.bill_first_name
                          ? `${o.ship_first_name || o.bill_first_name || ''} ${o.ship_last_name || o.bill_last_name || ''}`.trim()
                          : '—'}
                      </div>
                    </td>
                    <td>
                      <Badge status={o.status} />
                    </td>
                    <td className={styles.mono}>{baht(o.total)}</td>
                    <td className={styles.mono}>{formatDate(o.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Unread messages</h2>
          <Link to="/admin/messages?read=0" className={styles.seeAll}>
            View all unread →
          </Link>
        </div>
        {state.recentMessages.length === 0 ? (
          <div className={styles.emptyCard}>
            <div className={styles.emptyTitle}>All caught up.</div>
            <div className={styles.emptySub}>No unread messages.</div>
          </div>
        ) : (
          <ul className={styles.msgList}>
            {state.recentMessages.map((m) => (
              <li key={m.reference || m.id} className={styles.msgItem}>
                <div className={styles.msgRef}>{m.reference || 'MSG-?'}</div>
                <div className={styles.msgBody}>
                  <div className={styles.msgSender}>
                    <strong>
                      {m.first_name || ''} {m.last_name || ''}
                    </strong>
                    <span className={styles.msgEmail}>&lt;{m.email}&gt;</span>
                  </div>
                  <div className={styles.msgSubject}>{m.subject}</div>
                </div>
                <Link to={`/admin/messages/${m.reference || m.id}`} className={`btn btn-secondary ${styles.msgAction}`}>
                  Open →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
