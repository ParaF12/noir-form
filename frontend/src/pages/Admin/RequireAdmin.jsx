import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import styles from './AdminLayout.module.css';

export default function RequireAdmin() {
  const { user, loading, verified } = useAdminAuth();

  if (loading || !verified) {
    return (
      <div className={styles.adminShell}>
        <main className={styles.adminShellMain}>
          <div className={styles.loadingWrap}>
            <div className={styles.loadingTitle}>Loading…</div>
            <div className={styles.loadingBar} />
          </div>
        </main>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
