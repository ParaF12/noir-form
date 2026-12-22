import { useState } from 'react';
import styles from './Newsletter.module.css';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <section className={`${styles.section} section-padding`}>
      <div className="container">
        <div className={styles.inner}>
          <h2 className={styles.title}>Join the Journal</h2>
          <p className={styles.subtitle}>
            Receive new collection updates and stories.
          </p>
          {subscribed ? (
            <div className={styles.success}>
              Thank you. You're on the list.
            </div>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              <input
                type="email"
                className={styles.input}
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary">
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
