import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, ApiError } from '../../services/api';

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

const DETAIL_STYLES = {
  showPage: {
    paddingBottom: 80,
  },
  top: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 16,
  },
  title: {
    fontFamily: 'var(--font-serif)',
    fontSize: 32,
    fontWeight: 700,
    letterSpacing: '-0.02em',
    color: 'var(--color-black)',
    lineHeight: 1.1,
  },
  topActions: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  unreadBadge: {
    display: 'inline-block',
    marginLeft: 12,
    padding: '4px 10px',
    backgroundColor: 'var(--color-black)',
    color: 'var(--color-white)',
    fontSize: 10,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    fontWeight: 600,
    verticalAlign: 'middle',
  },
  banner: {
    border: '1px solid var(--color-black)',
    padding: '12px 16px',
    marginBottom: 24,
    fontSize: 12,
    letterSpacing: '0.02em',
    color: 'var(--color-black)',
    fontWeight: 600,
    backgroundColor: 'var(--color-white)',
  },
  bannerSuccess: {
    backgroundColor: 'var(--color-black)',
    color: 'var(--color-white)',
  },
  crumb: {
    fontSize: 11,
    fontWeight: 500,
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    color: 'var(--color-black)',
    textDecoration: 'none',
    borderBottom: '1px solid var(--color-black)',
    paddingBottom: 1,
  },
  metaCard: {
    border: '1px solid var(--color-light-gray)',
    backgroundColor: 'var(--color-white)',
    padding: 22,
    marginBottom: 20,
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '14px 24px',
  },
  metaRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    minWidth: 0,
  },
  metaLabel: {
    fontSize: 9,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: 'var(--color-dark-gray)',
    fontWeight: 500,
  },
  metaValue: {
    fontSize: 13,
    color: 'var(--color-black)',
    lineHeight: 1.4,
    wordBreak: 'break-word',
  },
  metaMono: {
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    letterSpacing: '0.01em',
  },
  bodyCard: {
    border: '1px solid var(--color-light-gray)',
    backgroundColor: 'var(--color-white)',
  },
  bodyTitle: {
    fontSize: 11,
    fontWeight: 500,
    letterSpacing: '0.2em',
    textTransform: 'uppercase',
    color: 'var(--color-black)',
    padding: '14px 22px',
    borderBottom: '1px solid var(--color-light-gray)',
  },
  bodyContent: {
    padding: 22,
    fontSize: 14,
    lineHeight: 1.65,
    color: 'var(--color-black)',
    whiteSpace: 'pre-wrap',
    letterSpacing: '0.005em',
  },
  loading: {
    padding: 48,
    textAlign: 'center',
    fontSize: 13,
    color: 'var(--color-medium-gray)',
  },
};

export default function AdminMessageShow() {
  const { ref } = useParams();
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [banner, setBanner] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setBanner(null);
    try {
      const res = await apiFetch(`/admin/messages/${ref}`);
      const outer = res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
        ? res.data
        : (res ?? {});
      const inner = outer?.message && typeof outer.message === 'object'
        ? outer.message
        : (outer?.data && typeof outer.data === 'object' ? outer.data : outer);
      setMsg(inner && ('id' in inner || 'reference' in inner || 'first_name' in inner || 'subject' in inner) ? inner : null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setBanner({ type: 'error', text: `Message ${ref} not found.` });
      } else {
        setBanner({ type: 'error', text: e.message || 'Failed to load message.' });
      }
    } finally {
      setLoading(false);
    }
  }, [ref]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async () => {
    setMarking(true);
    setBanner(null);
    try {
      await apiFetch(`/admin/messages/${ref}/read`, {
        method: 'PATCH',
        body: {},
      });
      setBanner({ type: 'success', text: 'Marked as read.' });
      setTimeout(() => setBanner(null), 2500);
      await load();
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to mark as read.' });
    } finally {
      setMarking(false);
    }
  };

  if (loading) {
    return (
      <div style={DETAIL_STYLES.showPage}>
        <div style={DETAIL_STYLES.top}>
          <h1 style={DETAIL_STYLES.title}>Loading message…</h1>
        </div>
      </div>
    );
  }

  if (!msg) {
    return (
      <div style={DETAIL_STYLES.showPage}>
        <div style={DETAIL_STYLES.top}>
          <div>
            <div className="section-title" style={{ marginBottom: 8 }}>
              <Link to="/admin/messages" style={DETAIL_STYLES.crumb}>← Inbox</Link>
            </div>
            <h1 style={DETAIL_STYLES.title}>Message not found</h1>
          </div>
          <Link to="/admin/messages" className="btn btn-secondary">Back</Link>
        </div>
        {banner && (
          <div style={DETAIL_STYLES.banner} role="alert">
            {banner.text}
          </div>
        )}
      </div>
    );
  }

  const isUnread = !msg.read_at;
  const reference = msg.reference || msg.ref || (msg.id ? `MSG-${msg.id}` : ref);

  return (
    <div style={DETAIL_STYLES.showPage}>
      <div style={DETAIL_STYLES.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Link to="/admin/messages" style={DETAIL_STYLES.crumb}>← Inbox</Link>
          </div>
          <h1 style={DETAIL_STYLES.title}>
            {reference}
            {isUnread && <span style={DETAIL_STYLES.unreadBadge}>Unread</span>}
          </h1>
        </div>
        <div style={DETAIL_STYLES.topActions}>
          {isUnread && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={marking}
              onClick={markRead}
            >
              {marking ? 'Marking…' : 'Mark as read'}
            </button>
          )}
          <Link to="/admin/messages" className="btn btn-secondary">Back</Link>
        </div>
      </div>

      {banner && (
        <div
          style={{
            ...DETAIL_STYLES.banner,
            ...(banner.type === 'success' ? DETAIL_STYLES.bannerSuccess : {}),
          }}
          role="alert"
          aria-live="polite"
        >
          {banner.text}
        </div>
      )}

      <div style={DETAIL_STYLES.metaCard}>
        <div style={DETAIL_STYLES.metaGrid}>
          <div style={DETAIL_STYLES.metaRow}>
            <span style={DETAIL_STYLES.metaLabel}>Subject</span>
            <span style={DETAIL_STYLES.metaValue}>{msg.subject || '(no subject)'}</span>
          </div>
          <div style={DETAIL_STYLES.metaRow}>
            <span style={DETAIL_STYLES.metaLabel}>Received</span>
            <span style={{ ...DETAIL_STYLES.metaValue, ...DETAIL_STYLES.metaMono }}>
              {dt(msg.created_at)}
            </span>
          </div>
          <div style={DETAIL_STYLES.metaRow}>
            <span style={DETAIL_STYLES.metaLabel}>From (name)</span>
            <span style={DETAIL_STYLES.metaValue}>
              {(msg.first_name || msg.last_name)
                ? `${msg.first_name || ''} ${msg.last_name || ''}`.trim()
                : (msg.name || '(no name)')}
            </span>
          </div>
          <div style={DETAIL_STYLES.metaRow}>
            <span style={DETAIL_STYLES.metaLabel}>Email</span>
            <span style={{ ...DETAIL_STYLES.metaValue, ...DETAIL_STYLES.metaMono }}>
              {msg.email ? (
                <a
                  href={`mailto:${msg.email}`}
                  style={{
                    color: 'var(--color-black)',
                    textDecoration: 'underline',
                    textDecorationThickness: 1,
                    textUnderlineOffset: 3,
                  }}
                >
                  {msg.email}
                </a>
              ) : '—'}
            </span>
          </div>
          <div style={DETAIL_STYLES.metaRow}>
            <span style={DETAIL_STYLES.metaLabel}>Phone</span>
            <span style={{ ...DETAIL_STYLES.metaValue, ...DETAIL_STYLES.metaMono }}>
              {msg.phone || '—'}
            </span>
          </div>
          <div style={DETAIL_STYLES.metaRow}>
            <span style={DETAIL_STYLES.metaLabel}>Read at</span>
            <span style={{ ...DETAIL_STYLES.metaValue, ...DETAIL_STYLES.metaMono }}>
              {msg.read_at ? dt(msg.read_at) : '—'}
            </span>
          </div>
        </div>
      </div>

      <div style={DETAIL_STYLES.bodyCard}>
        <div style={DETAIL_STYLES.bodyTitle}>Message body</div>
        <div style={DETAIL_STYLES.bodyContent}>
          {msg.message || msg.body || '(empty message)'}
        </div>
      </div>
    </div>
  );
}
