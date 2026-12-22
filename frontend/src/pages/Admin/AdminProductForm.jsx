import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, buildFormData, STORAGE_BASE_URL, ApiError } from '../../services/api';
import styles from './AdminProductForm.module.css';

const GENDER_OPTS = ['men', 'women', 'unisex', 'other'];
const SIZE_OPTS = ['R', 'M', 'L', 'XL'];
const BOOLS = ['sale', 'new_arrival', 'featured', 'sold_out', 'new'];

function defaultForm() {
  return {
    slug: '',
    name: '',
    category: '',
    gender: [],
    sizes: [],
    price: '',
    old_price: '',
    sale: false,
    new_arrival: false,
    featured: false,
    sold_out: false,
    new: false,
    description: '',
    material: '',
    size_fit: '',
    shipping: '',
  };
}

export default function AdminProductForm({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm());
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState([]);
  const [sizes, setSizes] = useState(SIZE_OPTS);

  const loadMeta = useCallback(async () => {
    try {
      const cfg = await apiFetch('/config/constants');
      const cats = (cfg?.data?.product_categories || []).filter((c) => c.id !== 'all' && c.id !== 'new');
      setCategories(cats);
      if (Array.isArray(cfg?.data?.product_sizes) && cfg.data.product_sizes.length) {
        setSizes(cfg.data.product_sizes);
      }
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load config' });
    }
  }, []);

  const loadProduct = useCallback(async () => {
    if (mode !== 'edit' || !id) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/admin/products/${id}`);
      const p = res?.data || res;
      if (!p) throw new Error('Product not found');
      const obj = {
        slug: p.slug || '',
        name: p.name || '',
        category: p.category || '',
        gender: Array.isArray(p.gender) ? [...p.gender] : [],
        sizes: Array.isArray(p.sizes) ? [...p.sizes] : [],
        price: p.price === null || p.price === undefined ? '' : String(p.price),
        old_price: p.old_price === null || p.old_price === undefined ? '' : String(p.old_price),
        sale: !!p.sale,
        new_arrival: !!p.new_arrival || !!p.newArrival,
        featured: !!p.featured,
        sold_out: !!p.sold_out || !!p.soldOut,
        new: !!p.new,
        description: p.description || '',
        material: p.material || '',
        size_fit: p.size_fit || p.sizeFit || '',
        shipping: p.shipping || '',
      };
      setForm(obj);
      setExistingImages(Array.isArray(p.images) ? [...p.images] : []);
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load product' });
    } finally {
      setLoading(false);
    }
  }, [mode, id]);

  useEffect(() => {
    loadMeta();
    if (mode === 'edit') loadProduct();
  }, [loadMeta, loadProduct, mode]);

  const patch = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleList = (listKey, v) => {
    setForm((prev) => {
      const arr = Array.isArray(prev[listKey]) ? [...prev[listKey]] : [];
      const idx = arr.indexOf(v);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(v);
      return { ...prev, [listKey]: arr };
    });
  };

  const onFiles = (e) => {
    const list = e.target.files;
    if (!list) return;
    const arr = [];
    for (let i = 0; i < list.length; i += 1) arr.push(list.item(i));
    setNewFiles((prev) => [...prev, ...arr]);
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setBanner(null);
    setSubmitting(true);
    try {
      const payload = {
        slug: form.slug.trim(),
        name: form.name.trim(),
        category: form.category || null,
        gender: form.gender,
        sizes: form.sizes,
        price: form.price === '' ? null : Number(form.price),
        old_price: form.old_price === '' ? null : Number(form.old_price),
        sale: !!form.sale,
        new_arrival: !!form.new_arrival,
        featured: !!form.featured,
        sold_out: !!form.sold_out,
        new: !!form.new,
        description: form.description || null,
        material: form.material || null,
        size_fit: form.size_fit || null,
        shipping: form.shipping || null,
      };
      const filesMap = newFiles.length ? { 'gallery_files[]': newFiles } : undefined;
      const fd = buildFormData(payload, filesMap);
      if (mode === 'create') {
        const res = await apiFetch('/admin/products', { method: 'POST', body: fd });
        const created = res?.data?.id ? res.data : res;
        setBanner({ type: 'success', text: 'Product created' });
        navigate(`/admin/products/${created.id}/edit`, { replace: true });
        return;
      }
      await apiFetch(`/admin/products/${id}`, { method: 'PATCH', body: fd });
      const fresh = await apiFetch(`/admin/products/${id}`);
      const p = fresh?.data || fresh;
      setExistingImages(Array.isArray(p?.images) ? [...p.images] : existingImages);
      setBanner({ type: 'success', text: 'Product saved' });
      setTimeout(() => setBanner(null), 2000);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422 && e.data?.errors) {
        const errs = {};
        for (const k of Object.keys(e.data.errors)) {
          const v = e.data.errors[k];
          errs[k] = Array.isArray(v) ? v[0] : String(v);
        }
        setErrors(errs);
        setBanner({ type: 'error', text: 'Please correct the errors below.' });
      } else {
        setBanner({ type: 'error', text: e.message || 'Save failed' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const imgSrc = (src) => {
    if (!src) return null;
    if (/^https?:\/\//.test(src)) return src;
    if (src.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
    return `${STORAGE_BASE_URL}/products/${src}`;
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.top}>
          <h1 className={styles.title}>Loading product…</h1>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Link to="/admin/products" className={styles.crumb}>← Products</Link>
          </div>
          <h1 className={styles.title}>{mode === 'create' ? 'New product' : 'Edit product'}</h1>
        </div>
        <div className={styles.topActions}>
          <Link to="/admin/products" className="btn btn-secondary">Cancel</Link>
          <button type="submit" form="product-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : mode === 'create' ? 'Create product' : 'Save changes'}
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : ''}`}
          role="alert"
          aria-live="polite"
        >
          {banner.text}
        </div>
      )}

      <form id="product-form" onSubmit={onSubmit} noValidate className={styles.form}>
        <section className={styles.section}>
          <div className={styles.sectionTitle}>Basics</div>
          <div className={styles.grid2}>
            <div className="form-group">
              <label htmlFor="pf-name">Name</label>
              <input id="pf-name" type="text" value={form.name} onChange={(e) => patch('name', e.target.value)} />
              {errors.name && <div className={styles.fieldErr}>{errors.name}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="pf-slug">Slug</label>
              <input id="pf-slug" type="text" value={form.slug} onChange={(e) => patch('slug', e.target.value)} />
              {errors.slug && <div className={styles.fieldErr}>{errors.slug}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="pf-category">Category</label>
              <select
                id="pf-category"
                value={form.category}
                onChange={(e) => patch('category', e.target.value)}
              >
                <option value="">Select category…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              {errors.category && <div className={styles.fieldErr}>{errors.category}</div>}
            </div>
            <div className={styles.groupRow}>
              <div className="form-group" style={{ flex: 1 }}>
                <label htmlFor="pf-price">Price (THB, integer)</label>
                <input id="pf-price" type="number" min="0" step="1" value={form.price} onChange={(e) => patch('price', e.target.value)} />
                {errors.price && <div className={styles.fieldErr}>{errors.price}</div>}
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label htmlFor="pf-oldprice">Old price (was, optional)</label>
                <input id="pf-oldprice" type="number" min="0" step="1" value={form.old_price} onChange={(e) => patch('old_price', e.target.value)} />
                {errors.old_price && <div className={styles.fieldErr}>{errors.old_price}</div>}
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>Gender / sizes / flags</div>
          <div className={styles.groupRow}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Gender</label>
              <div className={styles.checkRow}>
                {GENDER_OPTS.map((g) => (
                  <label key={g} className={styles.checkItem}>
                    <input
                      type="checkbox"
                      checked={form.gender.includes(g)}
                      onChange={() => toggleList('gender', g)}
                    />
                    <span>{g}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Sizes</label>
              <div className={styles.checkRow}>
                {sizes.map((s) => (
                  <label key={s} className={styles.checkItem}>
                    <input
                      type="checkbox"
                      checked={form.sizes.includes(s)}
                      onChange={() => toggleList('sizes', s)}
                    />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="form-group">
            <label>Flags</label>
            <div className={styles.checkRow}>
              {BOOLS.map((b) => (
                <label key={b} className={styles.checkItem}>
                  <input
                    type="checkbox"
                    checked={!!form[b]}
                    onChange={(e) => patch(b, e.target.checked)}
                  />
                  <span>{b === 'new_arrival' ? 'new arrival' : b}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>Gallery</div>
          {existingImages.length > 0 && (
            <div className={styles.galleryGrid}>
              {existingImages.map((src, i) => (
                <div key={i} className={styles.galleryItem}>
                  <img src={imgSrc(src)} alt={`${form.name || 'product'} ${i + 1}`} className={styles.galleryImg} />
                  <div className={styles.galleryCaption}>existing #{i + 1}</div>
                </div>
              ))}
            </div>
          )}
          <div className="form-group">
            <label htmlFor="pf-gallery">
              Upload additional images
              <span className={styles.hint}>(jpeg/png/webp · append to existing)</span>
            </label>
            <input
              id="pf-gallery"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={onFiles}
            />
            {newFiles.length > 0 && (
              <ul className={styles.fileList}>
                {newFiles.map((f, i) => (
                  <li key={`${f.name}-${i}`} className={styles.fileRow}>
                    <span className={styles.fileName}>{f.name}</span>
                    <span className={styles.fileSize}>{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                    <button
                      type="button"
                      className={styles.fileRemove}
                      onClick={() => removeNewFile(i)}
                    >
                      × remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>Details</div>
          <div className={styles.grid1}>
            <div className="form-group">
              <label htmlFor="pf-description">Description</label>
              <textarea id="pf-description" rows={6} value={form.description} onChange={(e) => patch('description', e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="pf-material">Material</label>
              <input id="pf-material" type="text" value={form.material} onChange={(e) => patch('material', e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="pf-sizefit">Size + fit</label>
              <input id="pf-sizefit" type="text" value={form.size_fit} onChange={(e) => patch('size_fit', e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="pf-shipping">Shipping info</label>
              <input id="pf-shipping" type="text" value={form.shipping} onChange={(e) => patch('shipping', e.target.value)} />
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}
