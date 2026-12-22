import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, STORAGE_BASE_URL } from '../../services/api';
import { useConfirmModal } from '../../components/Admin/ConfirmModal';
import styles from './AdminProductsList.module.css';

function baht(n) {
  return `฿ ${Number(n || 0).toLocaleString('en-US')}`;
}

function flagDot(on) {
  return on ? '●' : '○';
}

function thumbSrc(images) {
  if (!images || !images.length) return null;
  const first = images[0];
  if (!first) return null;
  if (/^https?:\/\//.test(first)) return first;
  if (first.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${first}`;
  return `${STORAGE_BASE_URL}/products/${first}`;
}

function searchMatch(p, q) {
  if (!q) return true;
  const lower = q.toLowerCase();
  const name = p.name?.toLowerCase?.() || '';
  const slug = p.slug?.toLowerCase?.() || '';
  return name.includes(lower) || slug.includes(lower);
}

export default function AdminProductsList() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, per_page: 12, current_page: 1, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('');
  const [filters, setFilters] = useState({
    sale: false,
    new_arrival: false,
    featured: false,
    sold_out: false,
  });
  const [perPage, setPerPage] = useState(12);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const { openConfirm } = useConfirmModal();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!categories.length) {
        const cfg = await apiFetch('/config/constants');
        const cats = (cfg?.data?.product_categories || []).filter((c) => c.id !== 'all' && c.id !== 'new');
        setCategories(cats);
      }
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (perPage) params.set('per_page', String(perPage));
      if (page > 1) params.set('page', String(page));
      if (filters.sale) params.set('sale', '1');
      if (filters.new_arrival) params.set('new_arrival', '1');
      if (filters.featured) params.set('featured', '1');
      if (filters.sold_out) params.set('sold_out', '1');
      const data = await apiFetch(`/admin/products?${params.toString()}`);
      const list = Array.isArray(data.data) ? data.data : [];
      setRows(list);
      setMeta(data.meta || { total: list.length, per_page: perPage, current_page: page, last_page: 1 });
    } catch (e) {
      setError(e.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [categories, category, perPage, page, filters]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => (search ? rows.filter((r) => searchMatch(r, search)) : rows), [rows, search]);

  const handleDelete = async (p) => {
    const ok = await openConfirm({
      title: 'Delete product?',
      message: `Delete #${p.id} "${p.name}" — this is permanent and cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiFetch(`/admin/products/${p.id}`, { method: 'DELETE' });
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
          <div className="section-title" style={{ marginBottom: 8 }}>Catalogue</div>
          <h1 className={styles.title}>Products <span className={styles.count}>({meta.total})</span></h1>
        </div>
        <div className={styles.actions}>
          <Link to="/admin/products/new" className="btn btn-primary">
            + New product
          </Link>
        </div>
      </div>

      {error && (
        <div className={styles.banner} role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={load}>
            Retry
          </button>
        </div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.toolbarGroup}>
          <label htmlFor="p-category" className={styles.visuallyHidden}>Category</label>
          <select
            id="p-category"
            className={styles.toolSelect}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          <label htmlFor="p-perpage" className={styles.visuallyHidden}>Per page</label>
          <select
            id="p-perpage"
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

          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search name / slug"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className={styles.checkGroup}>
          {['sale', 'new_arrival', 'featured', 'sold_out'].map((k) => (
            <label key={k} className={styles.check}>
              <input
                type="checkbox"
                checked={filters[k]}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, [k]: e.target.checked }));
                  setPage(1);
                }}
              />
              <span className={styles.checkLabel}>
                {k === 'new_arrival' ? 'new arrival' : k.replace('_', ' ')}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" style={{ width: 56 }}>Img</th>
              <th scope="col">id</th>
              <th scope="col">name</th>
              <th scope="col">slug</th>
              <th scope="col">cat</th>
              <th scope="col">gender</th>
              <th scope="col">sizes</th>
              <th scope="col">price</th>
              <th scope="col">old</th>
              <th scope="col" title="sale / new / featured / sold out">flags</th>
              <th scope="col">updated</th>
              <th scope="col" style={{ width: 72 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={12} className={styles.empty}>Loading…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={12} className={styles.empty}>No products match the current filters.</td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    {thumbSrc(p.images) ? (
                      <img
                        src={thumbSrc(p.images)}
                        alt=""
                        className={styles.thumb}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className={styles.thumbPlaceholder} />
                    )}
                  </td>
                  <td className={styles.mono}>{p.id}</td>
                  <td>
                    <div className={styles.productName}>{p.name}</div>
                  </td>
                  <td className={styles.mono}>{p.slug}</td>
                  <td className={styles.tag}>{p.category?.replace(/-/g, ' ')}</td>
                  <td className={styles.multiPill}>
                    {Array.isArray(p.gender) ? p.gender.join(', ') : p.gender || '—'}
                  </td>
                  <td className={styles.multiPill}>
                    {Array.isArray(p.sizes) ? p.sizes.join(' / ') : p.sizes || '—'}
                  </td>
                  <td className={styles.mono}>{baht(p.price)}</td>
                  <td className={styles.mono}>{p.old_price ? baht(p.old_price) : '—'}</td>
                  <td className={styles.flags} title="sale / new / featured / sold out">
                    <span aria-label={`sale:${p.sale ? 'on' : 'off'}`} className={p.sale ? styles.flagOn : styles.flagOff}>
                      {flagDot(p.sale)}
                    </span>
                    <span aria-label={`new:${p.new || p.new_arrival ? 'on' : 'off'}`} className={(p.new || p.new_arrival) ? styles.flagOn : styles.flagOff}>
                      {flagDot(p.new || p.new_arrival)}
                    </span>
                    <span aria-label={`featured:${p.featured ? 'on' : 'off'}`} className={p.featured ? styles.flagOn : styles.flagOff}>
                      {flagDot(p.featured)}
                    </span>
                    <span aria-label={`sold_out:${p.sold_out ? 'on' : 'off'}`} className={p.sold_out ? styles.flagOn : styles.flagOff}>
                      {flagDot(p.sold_out)}
                    </span>
                  </td>
                  <td className={styles.mono}>{p.updated_at ? new Date(p.updated_at).toLocaleDateString('en-GB') : '—'}</td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link to={`/admin/products/${p.id}/edit`} className={styles.rowLink} aria-label={`Edit ${p.name}`}>
                        Edit
                      </Link>
                      <button
                        type="button"
                        className={styles.rowLinkDanger}
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.name}`}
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
