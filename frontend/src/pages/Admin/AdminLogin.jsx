import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import styles from './AdminLogin.module.css';

export default function AdminLogin() {
  const { login, user } = useAdminAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user && user.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.ok) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        setErrors(res.errors || { _: 'Login failed' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.loginShell}>
      <div className={styles.loginCard}>
        <div className={styles.loginHeader}>
          <Link to="/" className={styles.loginWordmark}>
            NOIR FORM
          </Link>
          <div className={styles.loginTitle}>admin</div>
          <div className={styles.loginSubtitle}>
            Sign in to manage catalogue, orders and messages
          </div>
        </div>

        {errors._ && (
          <div className={styles.globalError} role="alert" aria-live="polite">
            {errors._}
          </div>
        )}

        <form onSubmit={onSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="admin-email">Email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@ondeck.test"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <div className={styles.fieldError}>{errors.email}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="password1234"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {errors.password && <div className={styles.fieldError}>{errors.password}</div>}
          </div>

          <button
            type="submit"
            className={`btn btn-primary btn-block ${styles.submitBtn}`}
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className={styles.footerRow}>
          <Link to="/" className={styles.cancelLink}>
            ← Back to store
          </Link>
          <div className={styles.credsHint}>
            demo: admin@ondeck.test / password1234
          </div>
        </div>
      </div>
    </div>
  );
}
