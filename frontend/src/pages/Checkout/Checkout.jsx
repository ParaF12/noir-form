import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Reveal from '../../components/Reveal/Reveal';
import { useCart } from '../../context/CartContext';
import { apiFetch, buildFormData } from '../../services/api';
import styles from './Checkout.module.css';

const GUEST_TOKEN_KEY = 'ondeck_guest_token';

const ISO2_MAP = [
  ['MM', ['myanmar', 'burma', 'mmr']],
  ['TH', ['thailand', 'thai', 'th']],
  ['SG', ['singapore', 'sg']],
  ['MY', ['malaysia', 'malay']],
  ['ID', ['indonesia', 'indo']],
  ['PH', ['philippines', 'philippine', 'pinas']],
  ['VN', ['vietnam', 'viet nam', 'vn']],
  ['KH', ['cambodia', 'khmer', 'khm']],
  ['LA', ['laos', 'lao']],
  ['CN', ['china', 'prc', 'chinese']],
  ['HK', ['hong kong', 'hongkong', 'hk']],
  ['TW', ['taiwan', 'roc']],
  ['JP', ['japan', 'jp']],
  ['KR', ['korea', 'south korea', 'kr']],
  ['IN', ['india', 'indian', 'in']],
  ['AU', ['australia', 'aussie', 'au']],
  ['NZ', ['new zealand', 'nz']],
  ['US', ['united states', 'usa', 'u.s.a', 'u.s.', 'america', 'us']],
  ['CA', ['canada', 'ca']],
  ['GB', ['united kingdom', 'uk', 'britain', 'great britain', 'england', 'gb']],
  ['IE', ['ireland', 'irish', 'ie']],
  ['FR', ['france', 'french', 'fr']],
  ['DE', ['germany', 'deutsch', 'de']],
  ['IT', ['italy', 'italian', 'it']],
  ['ES', ['spain', 'spanish', 'es']],
  ['PT', ['portugal', 'pt']],
  ['NL', ['netherlands', 'holland', 'dutch', 'nl']],
  ['BE', ['belgium', 'belgian', 'be']],
  ['CH', ['switzerland', 'swiss', 'ch']],
  ['SE', ['sweden', 'svensk', 'se']],
  ['NO', ['norway', 'norsk', 'no']],
  ['DK', ['denmark', 'dansk', 'dk']],
  ['FI', ['finland', 'finnish', 'suomi', 'fi']],
  ['PL', ['poland', 'polish', 'pl']],
  ['CZ', ['czech', 'czechia', 'cz']],
  ['AT', ['austria', 'oesterreich', 'at']],
  ['GR', ['greece', 'greek', 'hellas', 'gr']],
  ['TR', ['turkey', 'turkiye', 'tr']],
  ['AE', ['uae', 'emirates', 'united arab emirates', 'dubai', 'ae']],
  ['SA', ['saudi arabia', 'ksa', 'sa']],
  ['QA', ['qatar', 'qa']],
  ['KW', ['kuwait', 'kw']],
  ['IL', ['israel', 'israeli', 'il']],
  ['BR', ['brazil', 'brasil', 'br']],
  ['MX', ['mexico', 'mex']],
  ['AR', ['argentina', 'ar']],
  ['CL', ['chile', 'cl']],
  ['CO', ['colombia', 'co']],
  ['PE', ['peru', 'pe']],
  ['ZA', ['south africa', 'rsa', 'za']],
  ['EG', ['egypt', 'eg']],
  ['NG', ['nigeria', 'ng']],
  ['KE', ['kenya', 'ke']],
];

function toIso2(countryRaw) {
  if (!countryRaw) return '';
  const s = String(countryRaw).trim();
  if (!s) return '';
  if (s.length === 2) return s.toUpperCase();
  const key = s.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  for (const [iso, aliases] of ISO2_MAP) {
    if (aliases.some((a) => key.includes(a))) return iso;
  }
  return '';
}

function getGuestToken() {
  try {
    return localStorage.getItem(GUEST_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}
function setGuestToken(t) {
  try {
    if (t) localStorage.setItem(GUEST_TOKEN_KEY, t);
    else localStorage.removeItem(GUEST_TOKEN_KEY);
  } catch {}
}

export default function Checkout() {
  const { items, subtotal, shipping, total, clearCart } = useCart();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [confirm, setConfirm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postcode: '',
    paymentCode: '',
  });
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setFileName(f.name);
    const reader = new FileReader();
    reader.onload = (ev) => setFilePreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const removeFile = () => {
    setFile(null);
    setFilePreview(null);
    setFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (
      !form.email || !form.firstName || !form.lastName || !form.phone ||
      !form.address || !form.city || !form.country || !form.postcode
    ) {
      setSubmitError('Please fill in all required fields (including Phone and Postcode).');
      return;
    }
    if (!file) {
      setSubmitError('Please upload your payment screenshot before placing the order.');
      return;
    }
    if (items.length === 0) {
      setSubmitError('Your cart is empty. Add items before checking out.');
      return;
    }
    const countryCode = toIso2(form.country);
    if (!countryCode) {
      setSubmitError(`Country "${form.country}" is not recognized. Please use an ISO country code (e.g. MM, TH, US, GB) or a common name.`);
      return;
    }

    try {
      setSubmitting(true);

      let guestToken = getGuestToken();

      try {
        await apiFetch('/cart', {
          method: 'DELETE',
          headers: guestToken ? { 'X-Guest-Token': guestToken } : undefined,
        });
      } catch {
      }

      for (const item of items) {
        const res = await apiFetch('/cart', {
          method: 'POST',
          body: { product_id: item.productId, size: item.size, qty: item.quantity },
          headers: guestToken ? { 'X-Guest-Token': guestToken } : undefined,
        });
        const newToken =
          res?.data?.summary?.guest_token ||
          res?.summary?.guest_token ||
          res?.data?.guest_token ||
          res?.guest_token;
        if (newToken && newToken !== guestToken) {
          guestToken = newToken;
          setGuestToken(guestToken);
        }
      }

      const payload = {
        first_name: form.firstName,
        last_name: form.lastName,
        email: form.email,
        phone: form.phone,
        address: form.address,
        city: form.city,
        state: form.state || '',
        country: countryCode,
        postcode: form.postcode,
        payment_method: 'bank_transfer',
        billing_same: true,
        terms: true,
        order_notes: form.paymentCode ? `Payment code: ${form.paymentCode}` : '',
      };
      const fd = buildFormData(payload, { payment_slip: file });

      const orderRes = await apiFetch('/checkout', {
        method: 'POST',
        body: fd,
        headers: guestToken ? { 'X-Guest-Token': guestToken } : undefined,
      });
      const orderNum = orderRes?.data?.order_number || orderRes?.order_number || 'ONDECK-000000';
      setConfirm(orderNum);
    } catch (err) {
      const validationLines = [];
      if (err && err.data && err.data.errors) {
        for (const [k, msgs] of Object.entries(err.data.errors)) {
          if (Array.isArray(msgs)) {
            for (const m of msgs) validationLines.push(`- ${k}: ${m}`);
          } else {
            validationLines.push(`- ${k}: ${msgs}`);
          }
        }
      }
      const message = err?.message || 'Unable to place order.';
      setSubmitError(message + (validationLines.length ? `\n${validationLines.join('\n')}` : ''));
    } finally {
      setSubmitting(false);
    }
  };

  const continueShopping = () => {
    clearCart();
    setConfirm(null);
    setGuestToken('');
    navigate('/shop');
  };

  if (items.length === 0 && !confirm) {
    return (
      <main className="container">
        <Reveal>
          <div className={styles['empty-page']}>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Your cart is empty</h2>
            <p style={{ color: 'var(--color-medium-gray)', marginBottom: 32 }}>
              Add some items before checking out.
            </p>
            <Link to="/shop" className="btn btn-primary">Continue Shopping</Link>
          </div>
        </Reveal>
      </main>
    );
  }

  return (
    <main className={`${styles.page} container`}>
      <form onSubmit={placeOrder}>
        <div className={styles.grid}>
          <Reveal as="div" delay={0}>
            {submitError && <div className={styles['submit-error']}>{submitError}</div>}
            <div className={styles['section-block']}>
              <div className={styles['section-label']}>Customer Information</div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" required value={form.email} onChange={update('email')} placeholder="you@example.com" />
              </div>
              <div className={styles['form-two']}>
                <div className="form-group">
                  <label>First Name</label>
                  <input type="text" required value={form.firstName} onChange={update('firstName')} />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input type="text" required value={form.lastName} onChange={update('lastName')} />
                </div>
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="tel" required value={form.phone} onChange={update('phone')} placeholder="+1 (000) 000-0000" />
              </div>
            </div>

            <Reveal delay={1}>
              <div className={styles['section-block']}>
                <div className={styles['section-label']}>Shipping Address</div>
                <div className="form-group">
                  <label>Address</label>
                  <input type="text" required value={form.address} onChange={update('address')} placeholder="Street address, apartment, etc." />
                </div>
                <div className={styles['form-two']}>
                  <div className="form-group">
                    <label>City</label>
                    <input type="text" required value={form.city} onChange={update('city')} />
                  </div>
                  <div className="form-group">
                    <label>State / Region</label>
                    <input type="text" value={form.state} onChange={update('state')} />
                  </div>
                </div>
                <div className={styles['form-two']}>
                  <div className="form-group">
                    <label>Country</label>
                    <input type="text" required value={form.country} onChange={update('country')} placeholder="Thailand / Myanmar / MM / US / GB" />
                  </div>
                  <div className="form-group">
                    <label>Postcode</label>
                    <input type="text" required value={form.postcode} onChange={update('postcode')} />
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={2}>
              <div className={styles['section-block']}>
                <div className={styles['section-label']}>Payment</div>
                <div className={styles['payment-block']}>
                  <label className={styles['payment-label']}>
                    <input type="radio" name="pay" defaultChecked className={styles['payment-radio']} />
                    Bank Transfer
                  </label>
                  <div className={styles['bank-info']}>
                    <div className={styles['bank-row']}>
                      <span className={styles['b-label']}>Bank Name</span>
                      <span className={styles['b-value']}>First Global Bank</span>
                    </div>
                    <div className={styles['bank-row']}>
                      <span className={styles['b-label']}>Account Name</span>
                      <span className={styles['b-value']}>NOIR FORM Studio</span>
                    </div>
                    <div className={styles['bank-row']}>
                      <span className={styles['b-label']}>Account Number</span>
                      <span className={styles['b-value']}>000 1234 567890</span>
                    </div>
                  </div>
                  <div className={styles.instruction}>
                    Please transfer the total amount to the account above. After transferring, upload a screenshot of the payment and enter the payment reference code below.
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ marginBottom: 10 }}>Upload Payment Screenshot (required)</label>
                    {filePreview ? (
                      <div className={styles['file-preview']}>
                        <img src={filePreview} alt="preview" className={styles['file-preview-img']} />
                        <span className={styles['file-preview-name']}>{fileName}</span>
                        <button type="button" onClick={removeFile} className={styles['file-remove']}>Remove</button>
                      </div>
                    ) : (
                      <>
                        <input
                          type="file"
                          id="payment-file"
                          ref={fileInputRef}
                          accept="image/*,.pdf"
                          style={{ display: 'none' }}
                          onChange={handleFile}
                        />
                        <label htmlFor="payment-file" className={styles['file-label']}>
                          <div className={styles['file-label-text']}>Upload Payment Screenshot</div>
                          <div className={styles['file-label-sub']}>JPG, PNG or PDF (max 2MB)</div>
                        </label>
                      </>
                    )}
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Payment Code</label>
                    <input
                      type="text"
                      value={form.paymentCode}
                      onChange={update('paymentCode')}
                      placeholder="Enter reference / payment code"
                    />
                  </div>
                </div>
              </div>
            </Reveal>
          </Reveal>

          <Reveal as="aside" delay={1}>
            <div className={styles.summary}>
              <div className={styles['summary-title']}>Order Summary</div>
              <div style={{ marginBottom: 12 }}>
                {items.map((item) => (
                  <div key={item.id} className={styles['summary-item']}>
                    <div className={styles['summary-img-wrap']}>
                      <img src={item.image} alt={item.name} className={styles['summary-img']} />
                      <span className={styles['summary-qty']}>{item.quantity}</span>
                    </div>
                    <div>
                      <div className={styles['summary-item-name']}>{item.name}</div>
                      <div className={styles['summary-item-meta']}>
                        Size: {item.size}
                      </div>
                    </div>
                    <div className={styles['summary-item-price']}>
                      ฿{(item.price * item.quantity).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles['summary-row']}>
                <span>Subtotal</span>
                <span>฿{subtotal.toLocaleString()}</span>
              </div>
              <div className={styles['summary-row']}>
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Free' : `฿${shipping.toLocaleString()}`}</span>
              </div>
              <div className={`${styles['summary-row']} ${styles['label-lg']}`}>
                <span>Total</span>
                <span>฿{total.toLocaleString()}</span>
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting && <span className={styles['submit-loading']} />}
                {submitting ? 'Placing order…' : 'Place Order'}
              </button>
              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <Link to="/cart" style={{ fontSize: 12, color: 'var(--color-dark-gray)', textDecoration: 'underline' }}>
                  Back to Cart
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </form>

      {confirm && (
        <div className={styles['modal-overlay']}>
          <Reveal as="div" className={styles.modal}>
            <div className={styles['modal-icon']}>
              <svg viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className={styles['modal-title']}>Order Confirmed</h2>
            <p className={styles['modal-desc']}>Thank you for your order. We&apos;ll email you at {form.email} once payment is verified.</p>
            <div className={styles['modal-order']}>ORDER #{confirm}</div>
            <div className={styles['modal-note']}>
              Order saved in our system. You can check status using the order number above.
            </div>
            <button
              onClick={continueShopping}
              className="btn btn-primary btn-block"
            >
              Continue Shopping
            </button>
          </Reveal>
        </div>
      )}
    </main>
  );
}
