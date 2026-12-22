import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, buildFormData, STORAGE_BASE_URL, ApiError } from '../../services/api';
import styles from './AdminArticleForm.module.css';

const BLOCK_TYPES = ['heading', 'paragraph', 'figure'];

function emptyBlock(type) {
  if (type === 'heading') return { type: 'heading', text: '' };
  if (type === 'paragraph') return { type: 'paragraph', text: '' };
  if (type === 'figure') return { type: 'figure', image: '', caption: '' };
  return { type: 'paragraph', text: '' };
}

function defaultForm() {
  return {
    slug: '',
    title: '',
    category: '',
    featured: false,
    excerpt: '',
    author: { name: '', title: '', avatar: '' },
    coverImageFile: null,
    heroImageFile: null,
    existingCover: null,
    existingHero: null,
    published_at: new Date().toISOString().slice(0, 10),
    content: [],
  };
}

export default function AdminArticleForm({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm());
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState([]);

  const loadMeta = useCallback(async () => {
    try {
      const cfg = await apiFetch('/config/constants');
      const cats = cfg?.data?.article_categories || [];
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load config' });
    }
  }, []);

  const loadArticle = useCallback(async () => {
    if (mode !== 'edit' || !id) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/admin/articles/${id}`);
      const a = res?.data || res;
      if (!a) throw new Error('Article not found');
      const author =
        typeof a.author === 'string'
          ? (() => {
              try { return JSON.parse(a.author); } catch { return {}; }
            })()
          : (a.author || {});
      const content = Array.isArray(a.content)
        ? a.content
        : typeof a.content === 'string'
        ? (() => {
            try { return JSON.parse(a.content); } catch { return []; }
          })()
        : [];
      setForm({
        slug: a.slug || '',
        title: a.title || '',
        category: a.category || '',
        featured: !!a.featured,
        excerpt: a.excerpt || '',
        author: { name: author.name || '', title: author.title || '', avatar: author.avatar || '' },
        coverImageFile: null,
        heroImageFile: null,
        existingCover: a.cover_image || null,
        existingHero: a.hero_image || null,
        published_at: a.published_at ? new Date(a.published_at).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        content,
      });
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load article' });
    } finally {
      setLoading(false);
    }
  }, [mode, id]);

  useEffect(() => {
    loadMeta();
    if (mode === 'edit') loadArticle();
  }, [loadMeta, loadArticle, mode]);

  const patch = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));
  const patchAuthor = (k, v) => setForm((prev) => ({ ...prev, author: { ...prev.author, [k]: v } }));

  const addBlock = (type) => {
    setForm((prev) => ({ ...prev, content: [...prev.content, emptyBlock(type)] }));
  };
  const removeBlock = (i) => {
    setForm((prev) => ({ ...prev, content: prev.content.filter((_, idx) => idx !== i) }));
  };
  const moveBlock = (i, dir) => {
    setForm((prev) => {
      const arr = [...prev.content];
      const target = i + dir;
      if (target < 0 || target >= arr.length) return prev;
      const tmp = arr[i];
      arr[i] = arr[target];
      arr[target] = tmp;
      return { ...prev, content: arr };
    });
  };
  const patchBlock = (i, k, v) => {
    setForm((prev) => {
      const arr = prev.content.map((b, idx) => (idx === i ? { ...b, [k]: v } : b));
      return { ...prev, content: arr };
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setBanner(null);
    setSubmitting(true);
    try {
      const payload = {
        slug: form.slug.trim(),
        title: form.title.trim(),
        category: form.category || null,
        featured: !!form.featured,
        excerpt: form.excerpt || null,
        author: form.author,
        published_at: form.published_at || null,
        content: form.content,
      };
      const files = {};
      if (form.coverImageFile) files.cover_file = form.coverImageFile;
      if (form.heroImageFile) files.hero_file = form.heroImageFile;
      const fd = buildFormData(payload, files);
      if (mode === 'create') {
        const res = await apiFetch('/admin/articles', { method: 'POST', body: fd });
        const created = res?.data?.id ? res.data : res;
        setBanner({ type: 'success', text: 'Article created' });
        navigate(`/admin/articles/${created.id}/edit`, { replace: true });
        return;
      }
      await apiFetch(`/admin/articles/${id}`, { method: 'PATCH', body: fd });
      setBanner({ type: 'success', text: 'Article saved' });
      setTimeout(() => setBanner(null), 2000);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422 && e.data?.errors) {
        const errs = {};
        for (const k of Object.keys(e.data.errors)) {
          const v = e.data.errors[k];
          errs[k] = Array.isArray(v) ? v[0] : String(v);
        }
        setErrors(errs);
        const topKeys = Object.keys(errs);
        if (topKeys.length === 0) {
          setBanner({ type: 'error', text: 'Please correct the errors below.' });
        } else {
          const list = topKeys.map((k) => `${humanizeField(k)} — ${errs[k]}`);
          setBanner({ type: 'error', text: `Please correct the errors below:\n${list.join('\n')}`, list });
        }
      } else {
        setBanner({ type: 'error', text: e.message || 'Save failed' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  function humanizeField(k) {
    if (!k) return k;
    return k
      .replace(/^author\./, 'Author — ')
      .replace(/^content\.(\d+)\.type$/, (_, i) => `Content block #${Number(i) + 1} type`)
      .replace(/^content\.(\d+)\.(text|image|caption)$/, (_, i, f) => `Content block #${Number(i) + 1} ${f}`)
      .replace(/^content$/, 'Content (must add at least 1 block)')
      .replace(/[_.]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const imgSrc = (src) => {
    if (!src) return null;
    if (/^https?:\/\//.test(src)) return src;
    if (src.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
    if (src.startsWith('/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
    return `${STORAGE_BASE_URL}/${src}`;
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.top}>
          <h1 className={styles.title}>Loading article…</h1>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Link to="/admin/articles" className={styles.crumb}>← Articles</Link>
          </div>
          <h1 className={styles.title}>{mode === 'create' ? 'New article' : 'Edit article'}</h1>
        </div>
        <div className={styles.topActions}>
          <Link to="/admin/articles" className="btn btn-secondary">Cancel</Link>
          <button type="submit" form="article-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : mode === 'create' ? 'Create article' : 'Save changes'}
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : styles.bannerError}`}
          role="alert"
          aria-live="polite"
        >
          {banner.list ? (
            <>
              <div style={{ fontWeight: 700, marginBottom: 8, letterSpacing: 0.02 }}>Please correct the errors below:</div>
              <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {banner.list.map((item, i) => (
                  <li key={i} style={{ fontSize: 12, letterSpacing: 0.01 }}>{item}</li>
                ))}
              </ul>
            </>
          ) : banner.text?.includes('\n') ? (
            <>
              <div style={{ fontWeight: 700, marginBottom: 8, letterSpacing: 0.02 }}>
                {banner.text.split('\n')[0]}
              </div>
              <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {banner.text.split('\n').slice(1).map((line, i) => (
                  <li key={i} style={{ fontSize: 12, letterSpacing: 0.01 }}>{line}</li>
                ))}
              </ul>
            </>
          ) : banner.text}
        </div>
      )}

      <form id="article-form" onSubmit={onSubmit} noValidate className={styles.form}>
        <section className={styles.section}>
          <div className={styles.sectionTitle}>Basics</div>
          <div className={styles.grid2}>
            <div className="form-group">
              <label htmlFor="af-title">Title</label>
              <input id="af-title" type="text" value={form.title} onChange={(e) => patch('title', e.target.value)} />
              {errors.title && <div className={styles.fieldErr}>{errors.title}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="af-slug">Slug</label>
              <input id="af-slug" type="text" value={form.slug} onChange={(e) => patch('slug', e.target.value)} />
              {errors.slug && <div className={styles.fieldErr}>{errors.slug}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="af-category">Category</label>
              <select id="af-category" value={form.category} onChange={(e) => patch('category', e.target.value)}>
                <option value="">Select category…</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.category && <div className={styles.fieldErr}>{errors.category}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="af-published">Published date</label>
              <input id="af-published" type="date" value={form.published_at} onChange={(e) => patch('published_at', e.target.value)} />
            </div>
          </div>
          <label className={styles.checkLarge}>
            <input
              type="checkbox"
              checked={!!form.featured}
              onChange={(e) => patch('featured', e.target.checked)}
            />
            <span>Featured on Journal homepage</span>
          </label>
          <div className="form-group">
            <label htmlFor="af-excerpt">Excerpt (short summary)</label>
            <textarea id="af-excerpt" rows={3} value={form.excerpt} onChange={(e) => patch('excerpt', e.target.value)} />
            {errors.excerpt && <div className={styles.fieldErr}>{errors.excerpt}</div>}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>Author</div>
          <div className={styles.grid2}>
            <div className="form-group">
              <label htmlFor="af-author-name">Author name</label>
              <input id="af-author-name" type="text" value={form.author.name} onChange={(e) => patchAuthor('name', e.target.value)} />
              {errors['author.name'] && <div className={styles.fieldErr}>{errors['author.name']}</div>}
              {!errors['author.name'] && errors.author && <div className={styles.fieldErr}>{errors.author}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="af-author-title">Author title / role</label>
              <input id="af-author-title" type="text" value={form.author.title} onChange={(e) => patchAuthor('title', e.target.value)} />
              {errors['author.title'] && <div className={styles.fieldErr}>{errors['author.title']}</div>}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="af-author-avatar">Avatar URL (optional)</label>
              <input id="af-author-avatar" type="text" placeholder="https://…" value={form.author.avatar} onChange={(e) => patchAuthor('avatar', e.target.value)} />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>Images</div>
          <div className={styles.grid2}>
            <div className="form-group">
              <label htmlFor="af-cover">Cover image {form.existingCover && <span className={styles.hint}>(existing shown; upload new to replace)</span>}</label>
              {form.existingCover && (
                <img src={imgSrc(form.existingCover)} alt="Cover" className={styles.imagePreview} />
              )}
              <input id="af-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => patch('coverImageFile', e.target.files && e.target.files[0])} />
              {errors.cover_image && <div className={styles.fieldErr}>{errors.cover_image}</div>}
              {errors.cover_file && <div className={styles.fieldErr}>{errors.cover_file}</div>}
              {form.coverImageFile && <div className={styles.pickedFile}>selected: {form.coverImageFile.name}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="af-hero">Hero image {form.existingHero && <span className={styles.hint}>(existing shown; upload new to replace)</span>}</label>
              {form.existingHero && (
                <img src={imgSrc(form.existingHero)} alt="Hero" className={styles.imagePreview} />
              )}
              <input id="af-hero" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => patch('heroImageFile', e.target.files && e.target.files[0])} />
              {errors.hero_image && <div className={styles.fieldErr}>{errors.hero_image}</div>}
              {errors.hero_file && <div className={styles.fieldErr}>{errors.hero_file}</div>}
              {form.heroImageFile && <div className={styles.pickedFile}>selected: {form.heroImageFile.name}</div>}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>
            Content blocks
            <span className={styles.hint}> — paragraph / heading / figure with caption (add at least 1)</span>
          </div>
          <div className={styles.blockTools}>
            {BLOCK_TYPES.map((t) => (
              <button type="button" key={t} className="btn btn-secondary" onClick={() => addBlock(t)}>
                + {t}
              </button>
            ))}
          </div>
          {(errors.content || form.content.length === 0) && errors.content && (
            <div className={styles.fieldErr} style={{ marginTop: 12 }}>{errors.content}</div>
          )}
          {form.content.length === 0 ? (
            <div className={styles.emptyBlocks}>No blocks yet — add one above.</div>
          ) : (
            <div className={styles.blockList}>
              {form.content.map((b, i) => (
                <div key={i} className={styles.blockItem}>
                  <div className={styles.blockHead}>
                    <div className={styles.blockBadge}>{b.type}</div>
                    <div className={styles.blockOrder}>
                      <span className={styles.blockIndex}>#{i + 1}</span>
                      <button type="button" className={styles.blockBtn} onClick={() => moveBlock(i, -1)} disabled={i === 0}>↑</button>
                      <button type="button" className={styles.blockBtn} onClick={() => moveBlock(i, +1)} disabled={i === form.content.length - 1}>↓</button>
                      <button type="button" className={styles.blockBtnDel} onClick={() => removeBlock(i)}>× remove</button>
                    </div>
                  </div>
                  <div className={styles.blockBody}>
                    {errors[`content.${i}.type`] && (
                      <div className={styles.fieldErr} style={{ marginBottom: 10 }}>
                        Block #{i + 1}: {errors[`content.${i}.type`]}
                      </div>
                    )}
                    {b.type === 'heading' && (
                      <div className="form-group">
                        <label htmlFor={`b-h-${i}`}>Heading text</label>
                        <input id={`b-h-${i}`} type="text" value={b.text || ''} onChange={(e) => patchBlock(i, 'text', e.target.value)} />
                        {errors[`content.${i}.text`] && <div className={styles.fieldErr}>{errors[`content.${i}.text`]}</div>}
                      </div>
                    )}
                    {b.type === 'paragraph' && (
                      <div className="form-group">
                        <label htmlFor={`b-p-${i}`}>Paragraph</label>
                        <textarea id={`b-p-${i}`} rows={4} value={b.text || ''} onChange={(e) => patchBlock(i, 'text', e.target.value)} />
                        {errors[`content.${i}.text`] && <div className={styles.fieldErr}>{errors[`content.${i}.text`]}</div>}
                      </div>
                    )}
                    {b.type === 'figure' && (
                      <>
                        <div className="form-group">
                          <label htmlFor={`b-f-img-${i}`}>Image URL</label>
                          <input id={`b-f-img-${i}`} type="text" value={b.image || ''} onChange={(e) => patchBlock(i, 'image', e.target.value)} />
                          {errors[`content.${i}.image`] && <div className={styles.fieldErr}>{errors[`content.${i}.image`]}</div>}
                        </div>
                        <div className="form-group">
                          <label htmlFor={`b-f-cap-${i}`}>Caption</label>
                          <input id={`b-f-cap-${i}`} type="text" value={b.caption || ''} onChange={(e) => patchBlock(i, 'caption', e.target.value)} />
                          {errors[`content.${i}.caption`] && <div className={styles.fieldErr}>{errors[`content.${i}.caption`]}</div>}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </form>
    </div>
  );
}
