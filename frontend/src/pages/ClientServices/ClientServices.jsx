import { useState } from 'react';
import Accordion from '../../components/Accordion/Accordion';
import Reveal from '../../components/Reveal/Reveal';
import { apiFetch, ApiError } from '../../services/api';
import styles from './ClientServices.module.css';

const faqs = [
  {
    id: 'shipping',
    title: 'Shipping',
    items: [
      {
        q: 'How long does shipping take?',
        a: 'Standard shipping typically takes 3–7 business days within domestic markets and 7–14 business days internationally. Express shipping is available at checkout for 1–3 business day delivery. All orders are processed within 1–2 business days of receipt.',
      },
    ],
  },
  {
    id: 'payment',
    title: 'Payment',
    items: [
      {
        q: 'What payment methods are available?',
        a: 'We accept all major credit cards (Visa, Mastercard, American Express, Discover), as well as PayPal. We also offer bank transfer at checkout for those who prefer direct deposit. All transactions are secured with industry-standard SSL encryption.',
      },
    ],
  },
  {
    id: 'size-check',
    title: 'Size Check',
    items: [
      {
        q: 'How do I choose my size?',
        a: 'Our sizing follows a technical contemporary fit. We recommend referring to the specific garment measurements found on each product page. Our team is also available via the size check tool to provide personalized advice based on your body proportions.',
      },
    ],
  },
  {
    id: 'support',
    title: 'Support',
    items: [
      {
        q: 'What are your customer service hours?',
        a: 'Our support team is available Monday to Friday, 9:00 AM to 6:00 PM (GMT +8). We are closed on weekends and public holidays, but respond to all messages in the order they are received when we reopen.',
      },
      {
        q: 'How do I contact customer support?',
        a: 'You can reach our customer service team via the form below, or by email at concierge@noirform.com. Our team responds within 1 business day, Monday through Friday. Response times may be slightly longer during sale periods.',
      },
    ],
  },
];

const serviceCards = [
  {
    id: 'shipping',
    num: '01',
    title: 'Shipping',
    desc: 'Global logistics and delivery tracking systems.',
    dark: false,
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="3" width="15" height="13" />
        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    ),
  },
  {
    id: 'payment',
    num: '02',
    title: 'Payment',
    desc: 'Secure gateways and deferred payment methods.',
    dark: false,
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    ),
  },
  {
    id: 'size-check',
    num: '03',
    title: 'Size Check',
    desc: 'Technical measurements and fitting guidance.',
    dark: false,
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0z" />
        <path d="m14.5 12.5 2-2" />
        <path d="m11.5 9.5 2-2" />
        <path d="m8.5 6.5 2-2" />
        <path d="m17.5 15.5 2-2" />
      </svg>
    ),
  },
  {
    id: 'atelier',
    num: '04',
    title: 'Support',
    desc: 'Direct communication with our design team.',
    dark: true,
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
    ),
  },
];

const generalFaqs = [
  { q: 'How long does shipping take?', a: faqs[0].items[0].a },
  { q: 'What payment methods are available?', a: faqs[1].items[0].a },
  { q: 'How do I choose my size?', a: faqs[2].items[0].a },
  { q: 'What are your customer service hours?', a: faqs[3].items[0].a },
];

export default function ClientServices() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [query, setQuery] = useState('');

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const scrollTo = (id) => {
    const el = document.getElementById(`section-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSent(false);
    if (!form.name || !form.email || !form.message) {
      setErrorMsg('Please fill in Name, Email and Message.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/contact', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim() || null,
          message: form.message,
        },
      });
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setSent(false), 6000);
    } catch (err) {
      let msg = err?.message || 'Failed to send your inquiry. Please try again.';
      if (err instanceof ApiError && err?.data?.errors) {
        const errs = err.data.errors;
        const first = Object.values(errs)[0];
        if (Array.isArray(first) && first[0]) msg = first[0];
        else if (typeof first === 'string') msg = first;
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <section className={`${styles.hero} container`}>
        <Reveal>
          <div className={styles.heroInner}>
            <div className={styles.heroText}>
              <div className={styles.eyebrow}>
                <span className={styles.eyebrowBar} />
                Support Center
              </div>
              <h1 className={styles.heroTitle}>
                Client<br />Services
              </h1>
              <p className={styles.heroSub}>
                Everything you need to know about your order, shipping, and styling. We're here to help you form your perfect silhouette.
              </p>
            </div>
            <form className={styles.searchWrap} onSubmit={(e) => e.preventDefault()} role="search">
              <input
                type="search"
                placeholder="Search for answers..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={styles.searchInput}
              />
              <button type="submit" className={styles.searchBtn} aria-label="Search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </form>
          </div>
        </Reveal>

        <Reveal delay={1}>
          <div className={styles.cardsGrid}>
            {serviceCards.map((card) => (
              <button
                key={card.id}
                className={`${styles.serviceCard} ${card.dark ? styles.dark : ''}`}
                onClick={() => scrollTo(card.id === 'atelier' ? 'contact' : card.id)}
              >
                <div className={styles.cardTop}>
                  <div className={styles.cardIcon}>{card.icon}</div>
                  <span className={styles.cardBadge}>{card.num}</span>
                </div>
                <div className={styles.cardLabel}>{card.title}</div>
                <div className={styles.cardDesc}>{card.desc}</div>
              </button>
            ))}
          </div>
        </Reveal>
      </section>

      <section className={styles.faqSection} id="section-general">
        <div className="container">
          <Reveal>
            <div className={styles.sectionEyebrow}>
              <span className={styles.eyebrowBar} />
              General Inquiries
            </div>
          </Reveal>
          <div className={styles.faqList}>
            {generalFaqs.map((item, i) => (
              <Reveal key={i} delay={Math.min(i + 1, 4)}>
                <Accordion title={item.q}>
                  <p>{item.a}</p>
                </Accordion>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.contactSection} id="section-contact">
        <div className={`container ${styles.contactInner}`}>
          <Reveal as="div" className={styles.contactLeft}>
            <h2 className={styles.contactTitle}>Connect with our Atelier Team</h2>
            <p className={styles.contactSub}>
              For bespoke inquiries, order adjustments, or technical garment details, please reach out. Our team responds within 1 business day.
            </p>
            <div className={styles.contactRows}>
              <div className={styles.contactRow}>
                <div className={styles.contactRowIcon}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div>
                  <div className={styles.contactRowLabel}>Email Us</div>
                  <div className={styles.contactRowValue}>concierge@noirform.com</div>
                </div>
              </div>
              <div className={styles.contactRow}>
                <div className={styles.contactRowIcon}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </div>
                <div>
                  <div className={styles.contactRowLabel}>Phone</div>
                  <div className={styles.contactRowValue}>+1 (888) NOIR-FRM</div>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal as="div" className={styles.contactRight} delay={1}>
            {sent && <div className={styles.successMsg}>Thank you. Your inquiry has been received.</div>}
            {errorMsg && !sent && <div className={styles.errorMsg}>{errorMsg}</div>}
            <form onSubmit={submit} className={styles.contactForm}>
              <div className={styles.formTwo}>
                <div className={styles.formGroup}>
                  <label>Full Name</label>
                  <input type="text" placeholder="John Doe" value={form.name} onChange={update('name')} required disabled={submitting} />
                </div>
                <div className={styles.formGroup}>
                  <label>Email Address</label>
                  <input type="email" placeholder="john@example.com" value={form.email} onChange={update('email')} required disabled={submitting} />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>Subject</label>
                <input type="text" placeholder="Order Status Inquiry" value={form.subject} onChange={update('subject')} disabled={submitting} />
              </div>
              <div className={styles.formGroup}>
                <label>Message</label>
                <textarea rows="5" placeholder="Describe your request in detail..." value={form.message} onChange={update('message')} required disabled={submitting} />
              </div>
              <button type="submit" className={styles.submitBtn} disabled={submitting}>
                {submitting ? 'SENDING…' : 'Initialize Inquiry'}
              </button>
            </form>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
