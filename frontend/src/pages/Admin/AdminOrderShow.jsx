import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, STORAGE_BASE_URL, ApiError } from '../../services/api';
import styles from './AdminOrderShow.module.css';

const FSM = {
  pending_payment: [
    { next: 'paid', label: 'Mark Paid', variant: 'primary' },
    { next: 'cancelled', label: 'Cancel Order', variant: 'secondary' },
  ],
  paid: [
    { next: 'shipped', label: 'Mark Shipped', variant: 'primary' },
    { next: 'cancelled', label: 'Cancel Order', variant: 'secondary' },
  ],
  shipped: [{ next: 'delivered', label: 'Mark Delivered', variant: 'primary' }],
  delivered: [],
  cancelled: [],
};

function baht(n) {
  return `฿ ${Number(n || 0).toLocaleString('en-US')}`;
}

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

function slipUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${path}`;
  if (path.startsWith('/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${path}`;
  return `${STORAGE_BASE_URL}/${path}`;
}

export default function AdminOrderShow() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patching, setPatching] = useState(false);
  const [banner, setBanner] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setBanner(null);
    try {
      const res = await apiFetch(`/admin/orders/${orderNumber}`);
      const d = res?.data || res;
      setOrder(d?.order || d);
      setItems(Array.isArray(d?.items) ? d.items : Array.isArray(d?.order_items) ? d.order_items : []);
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load order' });
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    load();
  }, [load]);

  const patchStatus = async (next) => {
    setPatching(true);
    setBanner(null);
    try {
      await apiFetch(`/admin/orders/${orderNumber}/status`, {
        method: 'PATCH',
        body: { status: next },
      });
      setBanner({ type: 'success', text: `Status updated → ${next.replace(/_/g, ' ')}` });
      setTimeout(() => setBanner(null), 2500);
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        setBanner({ type: 'error', text: e.data?.error || e.message || 'Invalid transition' });
      } else {
        setBanner({ type: 'error', text: e.message || 'Failed to update status' });
      }
    } finally {
      setPatching(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.top}>
          <h1 className={styles.title}>Loading order…</h1>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className={styles.page}>
        <div className={styles.top}>
          <h1 className={styles.title}>Order not found</h1>
          <Link to="/admin/orders" className="btn btn-secondary">← Back to orders</Link>
        </div>
        {banner && <div className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : ''}`}>{banner.text}</div>}
      </div>
    );
  }

  const transitions = FSM[order.status] || [];
  const slip = slipUrl(order.payment_slip_path);
  const bank = typeof order.bank_transfer_details === 'string'
    ? (() => { try { return JSON.parse(order.bank_transfer_details); } catch { return {}; } })()
    : (order.bank_transfer_details || {});

  const subtotalCalc = items.reduce((acc, i) => acc + (Number(i.unit_price) || 0) * (Number(i.quantity || i.qty) || 0), 0);
  const orderSubtotal = order.subtotal != null ? Number(order.subtotal) : subtotalCalc;

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Link to="/admin/orders" className={styles.crumb}>← Orders</Link>
          </div>
          <h1 className={styles.title}>
            {order.order_number}
            <span className={`${styles.badge} ${styles[`badge-${String(order.status || '').replace(/_/g, '-')}`] || ''}`}>
              {String(order.status || '').replace(/_/g, ' ')}
            </span>
          </h1>
          <div className={styles.metaLine}>
            <span>Created {dt(order.created_at)}</span>
            <span>Guest token {order.user_id ? '(user #' + order.user_id + ')' : '(anonymous)'}</span>
          </div>
        </div>
        <div className={styles.topActions}>
          <Link to="/admin/orders" className="btn btn-secondary">Back</Link>
        </div>
      </div>

      {banner && (
        <div className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : ''}`} role="alert" aria-live="polite">
          {banner.text}
        </div>
      )}

      <div className={styles.twoCol}>
        <section className={styles.columnLeft}>
          <div className={styles.card}>
            <div className={styles.cardTitle}>Shipping address</div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Name</span>
              <span className={styles.addrValue}>
                {order.ship_first_name || order.bill_first_name
                  ? `${order.ship_first_name || order.bill_first_name || ''} ${order.ship_last_name || order.bill_last_name || ''}`.trim()
                  : '—'}
              </span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Line 1</span>
              <span className={styles.addrValue}>{order.ship_line_1 || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Line 2</span>
              <span className={styles.addrValue}>{order.ship_line_2 || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>City</span>
              <span className={styles.addrValue}>{order.ship_city || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>State / Region</span>
              <span className={styles.addrValue}>{order.ship_state || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Country</span>
              <span className={styles.addrValue}>{order.ship_country || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Postcode</span>
              <span className={styles.addrValue}>{order.ship_postcode || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Phone</span>
              <span className={styles.addrValue}>{order.ship_phone || order.phone || '—'}</span>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardTitle}>Billing address</div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Name</span>
              <span className={styles.addrValue}>
                {order.bill_first_name
                  ? `${order.bill_first_name || ''} ${order.bill_last_name || ''}`.trim()
                  : 'Same as shipping'}
              </span>
            </div>
            {order.bill_first_name && (
              <>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>Line 1</span>
                  <span className={styles.addrValue}>{order.bill_line_1 || '—'}</span>
                </div>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>Line 2</span>
                  <span className={styles.addrValue}>{order.bill_line_2 || '—'}</span>
                </div>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>City</span>
                  <span className={styles.addrValue}>{order.bill_city || '—'}</span>
                </div>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>State / Region</span>
                  <span className={styles.addrValue}>{order.bill_state || '—'}</span>
                </div>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>Country</span>
                  <span className={styles.addrValue}>{order.bill_country || '—'}</span>
                </div>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>Postcode</span>
                  <span className={styles.addrValue}>{order.bill_postcode || '—'}</span>
                </div>
                <div className={styles.addrRow}>
                  <span className={styles.addrLabel}>Phone</span>
                  <span className={styles.addrValue}>{order.bill_phone || '—'}</span>
                </div>
              </>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardTitle}>Bank transfer details (order snapshot)</div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Bank</span>
              <span className={styles.addrValue}>{bank.bank || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Account no.</span>
              <span className={`${styles.addrValue} ${styles.mono}`}>{bank.account_no || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Account holder</span>
              <span className={styles.addrValue}>{bank.account_holder || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Branch</span>
              <span className={styles.addrValue}>{bank.branch || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>PromptPay</span>
              <span className={`${styles.addrValue} ${styles.mono}`}>{bank.promptpay_id || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Payment method</span>
              <span className={styles.addrValue}>{order.payment_method || 'bank_transfer'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Payment slip</span>
              <span className={styles.addrValue}>
                {slip ? (
                  <a href={slip} target="_blank" rel="noreferrer noopener" className={styles.linkUnder}>
                    View uploaded slip →
                  </a>
                ) : '—'}
              </span>
            </div>
            {order.order_notes && (
              <div className={styles.addrRow}>
                <span className={styles.addrLabel}>Notes</span>
                <span className={styles.addrValue}>{order.order_notes}</span>
              </div>
            )}
          </div>
        </section>

        <section className={styles.columnRight}>
          <div className={styles.card}>
            <div className={styles.cardTitle}>Status & lifecycle</div>
            <div className={styles.statusBlock}>
              <div className={styles.statusLabel}>Current status</div>
              <div className={`${styles.statusValue} ${styles['status-' + String(order.status || '').replace(/_/g, '-')]}`}>
                {String(order.status || 'unknown').replace(/_/g, ' ')}
              </div>
            </div>
            <div className={styles.tsGrid}>
              <div className={styles.tsItem}>
                <span className={styles.tsLabel}>Paid at</span>
                <span className={styles.tsValue + ' ' + styles.mono}>{dt(order.paid_at)}</span>
              </div>
              <div className={styles.tsItem}>
                <span className={styles.tsLabel}>Shipped at</span>
                <span className={styles.tsValue + ' ' + styles.mono}>{dt(order.shipped_at)}</span>
              </div>
              <div className={styles.tsItem}>
                <span className={styles.tsLabel}>Delivered at</span>
                <span className={styles.tsValue + ' ' + styles.mono}>{dt(order.delivered_at)}</span>
              </div>
              <div className={styles.tsItem}>
                <span className={styles.tsLabel}>Cancelled at</span>
                <span className={styles.tsValue + ' ' + styles.mono}>{dt(order.cancelled_at)}</span>
              </div>
            </div>

            <div className={styles.fsmBlock}>
              <div className={styles.fsmLabel}>Actions</div>
              {transitions.length === 0 ? (
                <div className={styles.fsmFrozen}>
                  Status frozen. No further transitions are available.
                </div>
              ) : (
                <div className={styles.fsmButtons}>
                  {transitions.map((t) => (
                    <button
                      key={t.next}
                      type="button"
                      className={`btn ${t.variant === 'primary' ? 'btn-primary' : 'btn-secondary'}`}
                      disabled={patching}
                      onClick={() => patchStatus(t.next)}
                    >
                      {patching ? 'Working…' : t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardTitle}>Line items (snapshot)</div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={styles.empty}>
                        No items recorded for this order.
                      </td>
                    </tr>
                  ) : (
                    items.map((i, idx) => {
                      const q = Number(i.quantity || i.qty) || 0;
                      const up = Number(i.unit_price) || 0;
                      return (
                        <tr key={i.id || idx}>
                          <td>
                            <div className={styles.prodName}>{i.name_snapshot || i.product_name || i.name || 'Item #' + (i.product_id || idx + 1)}</div>
                            {i.slug_snapshot && <div className={`${styles.prodSlug} ${styles.mono}`}>{i.slug_snapshot}</div>}
                          </td>
                          <td className={styles.mono}>{i.size || '—'}</td>
                          <td className={styles.mono}>{q}</td>
                          <td className={styles.mono}>{baht(up)}</td>
                          <td className={`${styles.mono} ${styles.totalBold}`}>{baht(up * q)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4} className={styles.footLabel}>Subtotal</td>
                    <td className={`${styles.mono} ${styles.footValue}`}>{baht(orderSubtotal)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className={styles.footLabel}>Shipping</td>
                    <td className={`${styles.mono} ${styles.footValue}`}>{baht(order.shipping || 0)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className={styles.footTotalLabel}>Total</td>
                    <td className={`${styles.mono} ${styles.footTotalValue}`}>{baht(order.total || 0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardTitle}>Customer</div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Email</span>
              <span className={styles.addrValue}>
                <a href={`mailto:${order.email || ''}`} className={styles.linkUnder}>{order.email || '—'}</a>
              </span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>Phone</span>
              <span className={`${styles.addrValue} ${styles.mono}`}>{order.phone || '—'}</span>
            </div>
            <div className={styles.addrRow}>
              <span className={styles.addrLabel}>User id</span>
              <span className={`${styles.addrValue} ${styles.mono}`}>{order.user_id || '(guest checkout)'}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
