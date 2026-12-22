import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, buildFormData, STORAGE_BASE_URL, ApiError } from '../../services/api';
import styles from './AdminSeasonForm.module.css';

function defaultForm() {
  return {
    label: '',
    slug: '',
    description: '',
    sort_order: 0,
    is_published: true,
  };
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function absPieceImg(src) {
  if (!src) return '';
  if (/^https?:\/\//.test(src)) return src;
  if (src.startsWith('/storage/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
  if (src.startsWith('/')) return `${STORAGE_BASE_URL.replace(/\/storage$/, '')}${src}`;
  return src;
}

export default function AdminSeasonForm({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(defaultForm());
  const [pieces, setPieces] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);

  const load = useCallback(async () => {
    if (mode !== 'edit' || !id) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/admin/seasons/${id}`);
      const s = res?.data || res;
      if (!s) throw new Error('Season not found');
      setForm({
        label: s.label || '',
        slug: s.slug || '',
        description: s.description || '',
        sort_order: s.sort_order === null || s.sort_order === undefined ? 0 : Number(s.sort_order),
        is_published: !!s.is_published,
      });
      const raw = Array.isArray(s.pieces) ? s.pieces : [];
      setPieces(raw.map((p, i) => ({
        key: `${i}-${Date.now()}`,
        title: p?.title || '',
        img: p?.img || '',
      })));
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load season' });
    } finally {
      setLoading(false);
    }
  }, [mode, id]);

  useEffect(() => {
    if (mode === 'edit') load();
  }, [mode, load]);

  const patch = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const autoSlugFromLabel = () => {
    if (form.slug) return;
    const v = slugify(form.label);
    if (v) patch('slug', v);
  };

  const addBlankPiece = () => setPieces((prev) => [...prev, { key: `${Date.now()}-${Math.random()}`, title: '', img: '' }]);

  const patchPiece = (key, field, value) => {
    setPieces((prev) => prev.map((p) => (p.key === key ? { ...p, [field]: value } : p)));
  };

  const removePiece = (key) => setPieces((prev) => prev.filter((p) => p.key !== key));

  const movePiece = (key, dir) => {
    setPieces((prev) => {
      const idx = prev.findIndex((p) => p.key === key);
      if (idx < 0) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const copy = prev.slice();
      const [removed] = copy.splice(idx, 1);
      copy.splice(newIdx, 0, removed);
      return copy;
    });
  };

  const onPieceFiles = (e) => {
    const list = e.target.files;
    if (!list) return;
    const added = [];
    for (let i = 0; i < list.length; i += 1) added.push(list.item(i));
    setNewFiles((prev) => [...prev, ...added]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeNewFile = (idx) => setNewFiles((prev) => prev.filter((_, i) => i !== idx));

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setBanner(null);
    setSubmitting(true);
    try {
      const piecesPayload = pieces.map((p) => ({ title: String(p.title || ''), img: String(p.img || '') }));
      const payload = {
        label: String(form.label || '').trim(),
        slug: String(form.slug || '').trim(),
        description: form.description || null,
        pieces: piecesPayload,
        sort_order: form.sort_order === '' ? 0 : Number(form.sort_order),
        is_published: !!form.is_published,
      };
      const fileMap = newFiles.length ? { 'piece_files[]': newFiles } : undefined;
      const fd = buildFormData(payload, fileMap);
      if (mode === 'create') {
        const res = await apiFetch('/admin/seasons', { method: 'POST', body: fd });
        const created = res?.data?.id ? res.data : res;
        setBanner({ type: 'success', text: 'Season created' });
        navigate(`/admin/seasons/${created.id}/edit`, { replace: true });
        return;
      }
      const res = await apiFetch(`/admin/seasons/${id}`, { method: 'POST', body: fd });
      const s = res?.data || res;
      const raw = Array.isArray(s?.pieces) ? s.pieces : [];
      setPieces(raw.map((p, i) => ({
        key: `${i}-${Date.now()}`,
        title: p?.title || '',
        img: p?.img || '',
      })));
      setNewFiles([]);
      setBanner({ type: 'success', text: 'Season saved' });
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

  const previewUrls = useMemo(() => {
    return newFiles.map((f) => ({ file: f, url: URL.createObjectURL(f) }));
  }, [newFiles]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.top}>
          <h1 className={styles.title}>Loading season…</h1>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>
            <Link to="/admin/seasons" className={styles.crumb}>← Seasons</Link>
          </div>
          <h1 className={styles.title}>{mode === 'create' ? 'New season' : 'Edit season'}</h1>
        </div>
        <div className={styles.topActions}>
          <Link to="/admin/seasons" className="btn btn-secondary">Cancel</Link>
          <button type="submit" form="season-form" className="btn btn-primary" disabled={submitting || heroUploading}>
            {submitting ? 'Saving…' : mode === 'create' ? 'Create season' : 'Save changes'}
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : styles.bannerError}`}
          role="alert"
        >
          {banner.text}
        </div>
      )}

      <form id="season-form" onSubmit={onSubmit} noValidate className={styles.form}>
        <section className={styles.section}>
          <div className={styles.sectionTitle}>Basics</div>
          <div className={styles.grid2}>
            <div className="form-group">
              <label htmlFor="sf-label">Label</label>
              <input
                id="sf-label"
                type="text"
                value={form.label}
                onBlur={autoSlugFromLabel}
                onChange={(e) => patch('label', e.target.value)}
                placeholder="e.g. SEASON 5"
              />
              {errors.label && <div className={styles.fieldErr}>{errors.label}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="sf-slug">Slug</label>
              <input
                id="sf-slug"
                type="text"
                value={form.slug}
                onChange={(e) => patch('slug', slugify(e.target.value))}
                placeholder="season-5"
              />
              {errors.slug && <div className={styles.fieldErr}>{errors.slug}</div>}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="sf-description">Description (optional)</label>
              <textarea
                id="sf-description"
                rows={3}
                value={form.description}
                onChange={(e) => patch('description', e.target.value)}
                placeholder="Short note shown above the collection grid…"
              />
            </div>
            <div className="form-group">
              <label htmlFor="sf-sort">Sort order (ascending)</label>
              <input
                id="sf-sort"
                type="number"
                min={0}
                step={1}
                value={form.sort_order}
                onChange={(e) => patch('sort_order', e.target.value)}
              />
            </div>
            <div className={styles.groupRow}>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={!!form.is_published}
                  onChange={(e) => patch('is_published', e.target.checked)}
                />
                <span>Published (visible on public Season page)</span>
              </label>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>Pieces / Collection images</span>
            <div className={styles.sectionActions}>
              <button type="button" className="btn btn-secondary" onClick={addBlankPiece}>+ Add empty slot</button>
              <label className={`btn btn-secondary ${styles.uploadBtn}`}>
                + Upload images
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  multiple
                  hidden
                  onChange={onPieceFiles}
                  disabled={submitting || heroUploading}
                />
              </label>
            </div>
          </div>

          <p className={styles.hint}>
            Upload images directly — each uploaded file becomes a new piece row. You can reorder rows and give each a title.
          </p>

          {pieces.length === 0 && newFiles.length === 0 ? (
            <div className={styles.emptyPiece}>No pieces yet. Add empty slots or upload images to start.</div>
          ) : null}

          {pieces.length > 0 && (
            <div className={styles.piecesGrid}>
              {pieces.map((p, i) => (
                <div key={p.key} className={styles.pieceCard}>
                  <div className={styles.pieceTop}>
                    <div className={styles.pieceIdx}>#{i + 1}</div>
                    <div className={styles.pieceArrange}>
                      <button type="button" className={styles.arrBtn} onClick={() => movePiece(p.key, -1)} disabled={i === 0}>↑</button>
                      <button type="button" className={styles.arrBtn} onClick={() => movePiece(p.key, 1)} disabled={i === pieces.length - 1}>↓</button>
                      <button type="button" className={styles.delBtn} onClick={() => removePiece(p.key)} aria-label="Remove piece">✕</button>
                    </div>
                  </div>
                  <div className={styles.piecePreview}>
                    {absPieceImg(p.img) ? (
                      <img src={absPieceImg(p.img)} alt="" className={styles.pieceImg} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    ) : (
                      <div className={styles.piecePlaceholder}>No image</div>
                    )}
                  </div>
                  <div className="form-group" style={{ marginTop: 10 }}>
                    <label>Title / Piece name</label>
                    <input type="text" value={p.title} onChange={(e) => patchPiece(p.key, 'title', e.target.value)} placeholder="Structure Jacket" />
                  </div>
                  <div className="form-group">
                    <label>Image URL (if not uploaded)</label>
                    <input type="text" value={p.img} onChange={(e) => patchPiece(p.key, 'img', e.target.value)} placeholder="/storage/seasons/season-x-0.jpg" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {newFiles.length > 0 && (
            <div className={styles.uploadsBlock}>
              <div className={styles.uploadsTitle}>Pending uploads — added to the end of the pieces list on save: {newFiles.length} file(s)</div>
              <div className={styles.piecesGrid}>
                {previewUrls.map((p, i) => (
                  <div key={`up-${i}-${p.file.name}`} className={styles.pieceCard}>
                    <div className={styles.pieceTop}>
                      <div className={styles.pieceIdx}>NEW #{pieces.length + i + 1}</div>
                      <div className={styles.pieceArrange}>
                        <button type="button" className={styles.delBtn} onClick={() => removeNewFile(i)} aria-label="Remove pending upload">✕</button>
                      </div>
                    </div>
                    <div className={styles.piecePreview}>
                      <img src={p.url} alt="" className={styles.pieceImg} />
                    </div>
                    <div className={styles.fileNameLabel}>{p.file.name} ({Math.round(p.file.size / 1024)} KB)</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <HeroEditor disabled={submitting} onBanner={setBanner} heroUploading={heroUploading} setHeroUploading={setHeroUploading} />
      </form>
    </div>
  );
}

function HeroEditor({ disabled, onBanner, heroUploading, setHeroUploading }) {
  const fileInputRef = useRef(null);
  const [heroImage, setHeroImage] = useState('');
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/config/constants');
        if (active) setHeroImage(res?.data?.season?.hero_image || '');
      } catch (e) {
        if (active) onBanner({ type: 'error', text: e.message || 'Failed to load season hero image setting' });
      } finally {
        if (active) setFetching(false);
      }
    })();
    return () => { active = false; };
  }, [onBanner]);

  const absHero = absPieceImg(heroImage);

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f || saving || disabled) return;
    setHeroUploading(true);
    setSaving(true);
    onBanner(null);
    try {
      const fd = new FormData();
      fd.append('hero_file', f);
      const res = await apiFetch('/admin/config/season-hero', {
        method: 'POST',
        body: fd,
      });
      const uploaded = res?.data?.season_hero_image || '';
      if (!uploaded) throw new Error('Hero image upload failed — please try again with a JPG or PNG under 5MB.');
      setHeroImage(uploaded);
      onBanner({ type: 'success', text: 'Season page hero image updated.' });
      setTimeout(() => onBanner(null), 2500);
    } catch (e) {
      onBanner({ type: 'error', text: e.message || 'Hero image save failed.' });
    } finally {
      setSaving(false);
      setHeroUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const clearHero = async () => {
    if (!heroImage || saving || disabled) return;
    setHeroUploading(true);
    setSaving(true);
    onBanner(null);
    try {
      const configRes = await apiFetch('/admin/config');
      const current = (configRes?.data || {}) || {};
      await apiFetch('/admin/config', { method: 'PUT', body: { ...current, season_hero_image: '' } });
      setHeroImage('');
      onBanner({ type: 'success', text: 'Season page hero image cleared.' });
      setTimeout(() => onBanner(null), 2500);
    } catch (e) {
      onBanner({ type: 'error', text: e.message || 'Clear failed.' });
    } finally {
      setSaving(false);
      setHeroUploading(false);
    }
  };

  return (
    <section className={styles.section}>
      <div className={styles.sectionTitle}>
        <span>Season page hero image</span>
        <div className={styles.sectionActions}>
          <label className={`btn btn-secondary ${styles.uploadBtn} ${saving ? 'is-disabled' : ''}`}>
            {saving ? 'Uploading…' : 'Upload hero image'}
            <input type="file" ref={fileInputRef} accept="image/*,.png,.jpg,.jpeg,.webp" disabled={disabled || saving} hidden onChange={onFile} />
          </label>
          <button type="button" className="btn btn-secondary" onClick={clearHero} disabled={!heroImage || saving || disabled}>Clear</button>
        </div>
      </div>
      <p className={styles.hint}>
        Controls the full-width hero image at the top of the public Season page.
      </p>
      {fetching ? (
        <div className={styles.heroFallback}>Loading current hero…</div>
      ) : absHero ? (
        <div className={styles.heroPreview}>
          <img src={absHero} alt="Season page hero" />
        </div>
      ) : (
        <div className={styles.heroFallback}>No hero image set yet.</div>
      )}
    </section>
  );
}
