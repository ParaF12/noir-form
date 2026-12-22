import { useCallback, useEffect, useState } from 'react';
import { apiFetch, ApiError } from '../../services/api';
import styles from './AdminConfigEdit.module.css';

function baht(n) {
  return `฿ ${Number(n || 0).toLocaleString('en-US')}`;
}

const EMPTY = {
  pricing: {
    free_shipping_threshold_baht: 5250,
    flat_shipping_cost_baht: 525,
  },
  bank_transfer_details: {
    bank: '',
    account_no: '',
    account_holder: '',
    branch: '',
    promptpay_id: '',
  },
  store: {
    name: 'NOIR FORM',
    email: '',
    phone: '',
    address: '',
    tax_id: '',
  },
};

export default function AdminConfigEdit() {
  const [form, setForm] = useState(JSON.parse(JSON.stringify(EMPTY)));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);

  const fieldErr = (key) => {
    const e = errors?.[key];
    if (!e) return null;
    return Array.isArray(e) ? e[0] : e;
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/admin/config');
      const d = (res?.data && typeof res.data === 'object' && !Array.isArray(res.data) && ('free_shipping_threshold_baht' in res.data || 'store_name' in res.data))
        ? res.data
        : (res?.data ?? res ?? {});
      const bank = d.bank_transfer_details && typeof d.bank_transfer_details === 'object'
        ? d.bank_transfer_details
        : {};
      setForm({
        pricing: {
          free_shipping_threshold_baht: Number(d.free_shipping_threshold_baht ?? EMPTY.pricing.free_shipping_threshold_baht),
          flat_shipping_cost_baht: Number(d.flat_shipping_cost_baht ?? EMPTY.pricing.flat_shipping_cost_baht),
        },
        bank_transfer_details: {
          bank: bank.bank || '',
          account_no: bank.account_no || '',
          account_holder: bank.account_holder || '',
          branch: bank.branch || '',
          promptpay_id: bank.promptpay_id || '',
        },
        store: {
          name: d.store_name || EMPTY.store.name,
          email: d.store_email || '',
          phone: d.store_phone || '',
          address: d.store_address || '',
          tax_id: d.tax_id || '',
        },
      });
    } catch (e) {
      setBanner({ type: 'error', text: e.message || 'Failed to load configuration' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setPath = (path, value) => {
    setForm((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let cur = next;
      for (let i = 0; i < parts.length - 1; i++) {
        cur = cur[parts[i]] = cur[parts[i]] || {};
      }
      cur[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setBanner(null);
    try {
      await apiFetch('/admin/config', {
        method: 'PUT',
        body: {
          free_shipping_threshold_baht: Number(form.pricing.free_shipping_threshold_baht) || 0,
          flat_shipping_cost_baht: Number(form.pricing.flat_shipping_cost_baht) || 0,
          store_name: form.store.name || '',
          store_email: form.store.email || '',
          store_phone: form.store.phone || '',
          store_address: form.store.address || '',
          tax_id: form.store.tax_id || '',
          bank_transfer_details: form.bank_transfer_details,
        },
      });
      setBanner({ type: 'success', text: 'Configuration saved successfully.' });
      setTimeout(() => setBanner(null), 2800);
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        setErrors(e.data?.errors || {});
        setBanner({ type: 'error', text: e.data?.error || e.data?.message || 'Please check highlighted fields.' });
      } else {
        setBanner({ type: 'error', text: e.message || 'Failed to save configuration.' });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.top}>
          <h1 className={styles.title}>Loading configuration…</h1>
        </div>
      </div>
    );
  }

  const threshold = Number(form.pricing.free_shipping_threshold_baht) || 0;
  const rate = Number(form.pricing.flat_shipping_cost_baht) || 0;

  return (
    <form onSubmit={handleSubmit} className={styles.page} noValidate>
      <div className={styles.top}>
        <div>
          <div className="section-title" style={{ marginBottom: 8 }}>
            Settings
          </div>
          <h1 className={styles.title}>Store configuration</h1>
        </div>
        <div className={styles.topActions}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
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

      <div className={styles.previewCard}>
        <div className={styles.previewLabel}>Shipping preview (live)</div>
        <div className={styles.previewValue}>
          Free shipping over <span className={styles.previewEm}>{baht(threshold)}</span>
          {' · '}
          else flat <span className={styles.previewEm}>{baht(rate)}</span>
        </div>
      </div>

      <div className={styles.grid}>
        <section className={styles.card}>
          <div className={styles.cardTitle}>Pricing</div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="p.thr">
              Free shipping threshold (THB)
            </label>
            <input
              id="p.thr"
              type="number"
              min={0}
              step={25}
              value={form.pricing.free_shipping_threshold_baht}
              onChange={(e) => setPath('pricing.free_shipping_threshold_baht', e.target.value)}
              className={`form-input ${fieldErr('free_shipping_threshold_baht') ? 'form-input-error' : ''}`}
            />
            {fieldErr('free_shipping_threshold_baht') && (
              <div className="field-err">{fieldErr('free_shipping_threshold_baht')}</div>
            )}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="p.rate">
              Flat shipping cost (THB)
            </label>
            <input
              id="p.rate"
              type="number"
              min={0}
              step={25}
              value={form.pricing.flat_shipping_cost_baht}
              onChange={(e) => setPath('pricing.flat_shipping_cost_baht', e.target.value)}
              className={`form-input ${fieldErr('flat_shipping_cost_baht') ? 'form-input-error' : ''}`}
            />
            {fieldErr('flat_shipping_cost_baht') && (
              <div className="field-err">{fieldErr('flat_shipping_cost_baht')}</div>
            )}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardTitle}>Bank transfer details</div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="b.bank">Bank name</label>
            <input
              id="b.bank"
              type="text"
              value={form.bank_transfer_details.bank}
              onChange={(e) => setPath('bank_transfer_details.bank', e.target.value)}
              placeholder="e.g. Bangkok Bank"
              className={`form-input ${fieldErr('bank_transfer_details.bank') ? 'form-input-error' : ''}`}
            />
            {fieldErr('bank_transfer_details.bank') && (
              <div className="field-err">{fieldErr('bank_transfer_details.bank')}</div>
            )}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="b.acc">Account number</label>
            <input
              id="b.acc"
              type="text"
              value={form.bank_transfer_details.account_no}
              onChange={(e) => setPath('bank_transfer_details.account_no', e.target.value)}
              placeholder="e.g. 123-4-56789-0"
              className={`form-input ${fieldErr('bank_transfer_details.account_no') ? 'form-input-error' : ''}`}
            />
            {fieldErr('bank_transfer_details.account_no') && (
              <div className="field-err">{fieldErr('bank_transfer_details.account_no')}</div>
            )}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="b.holder">Account holder name</label>
            <input
              id="b.holder"
              type="text"
              value={form.bank_transfer_details.account_holder}
              onChange={(e) => setPath('bank_transfer_details.account_holder', e.target.value)}
              placeholder="Full name as registered with bank"
              className={`form-input ${fieldErr('bank_transfer_details.account_holder') ? 'form-input-error' : ''}`}
            />
            {fieldErr('bank_transfer_details.account_holder') && (
              <div className="field-err">{fieldErr('bank_transfer_details.account_holder')}</div>
            )}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="b.branch">Branch</label>
            <input
              id="b.branch"
              type="text"
              value={form.bank_transfer_details.branch}
              onChange={(e) => setPath('bank_transfer_details.branch', e.target.value)}
              placeholder="e.g. Siam Square Branch"
              className={`form-input ${fieldErr('bank_transfer_details.branch') ? 'form-input-error' : ''}`}
            />
            {fieldErr('bank_transfer_details.branch') && (
              <div className="field-err">{fieldErr('bank_transfer_details.branch')}</div>
            )}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="b.pp">PromptPay ID</label>
            <input
              id="b.pp"
              type="text"
              value={form.bank_transfer_details.promptpay_id}
              onChange={(e) => setPath('bank_transfer_details.promptpay_id', e.target.value)}
              placeholder="Phone or Citizen ID linked to PromptPay"
              className={`form-input ${fieldErr('bank_transfer_details.promptpay_id') ? 'form-input-error' : ''}`}
            />
            {fieldErr('bank_transfer_details.promptpay_id') && (
              <div className="field-err">{fieldErr('bank_transfer_details.promptpay_id')}</div>
            )}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardTitle}>Store details</div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="s.name">Store name</label>
            <input
              id="s.name"
              type="text"
              value={form.store.name}
              onChange={(e) => setPath('store.name', e.target.value)}
              className={`form-input ${fieldErr('store_name') ? 'form-input-error' : ''}`}
            />
            {fieldErr('store_name') && <div className="field-err">{fieldErr('store_name')}</div>}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="s.email">Contact email</label>
            <input
              id="s.email"
              type="email"
              value={form.store.email}
              onChange={(e) => setPath('store.email', e.target.value)}
              placeholder="store@ondeck.test"
              className={`form-input ${fieldErr('store_email') ? 'form-input-error' : ''}`}
            />
            {fieldErr('store_email') && <div className="field-err">{fieldErr('store_email')}</div>}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="s.phone">Phone</label>
            <input
              id="s.phone"
              type="tel"
              value={form.store.phone}
              onChange={(e) => setPath('store.phone', e.target.value)}
              placeholder="+66 …"
              className={`form-input ${fieldErr('store_phone') ? 'form-input-error' : ''}`}
            />
            {fieldErr('store_phone') && <div className="field-err">{fieldErr('store_phone')}</div>}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="s.addr">Address</label>
            <textarea
              id="s.addr"
              rows={3}
              value={form.store.address}
              onChange={(e) => setPath('store.address', e.target.value)}
              placeholder="Street, city, postcode, country"
              className={`form-input ${fieldErr('store_address') ? 'form-input-error' : ''}`}
            />
            {fieldErr('store_address') && <div className="field-err">{fieldErr('store_address')}</div>}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor="s.tax">Tax ID</label>
            <input
              id="s.tax"
              type="text"
              value={form.store.tax_id}
              onChange={(e) => setPath('store.tax_id', e.target.value)}
              placeholder="VAT / Tax ID (optional)"
              className={`form-input ${fieldErr('tax_id') ? 'form-input-error' : ''}`}
            />
            {fieldErr('tax_id') && <div className="field-err">{fieldErr('tax_id')}</div>}
          </div>
        </section>
      </div>
    </form>
  );
}
