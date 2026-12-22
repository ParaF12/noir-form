import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import styles from './AdminLayout.module.css';

const NAV_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/articles', label: 'Articles' },
  { to: '/admin/seasons', label: 'Seasons' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/config', label: 'Config' },
  { to: '/admin/messages', label: 'Messages' },
];

export default function AdminLayout() {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className={styles.adminShell}>
      <aside className={styles.sidebar} aria-label="Admin">
        <div className={styles.sidebarTop}>
          <Link to="/" className={styles.sidebarLogo}>
            NOIR FORM
          </Link>
        </div>
        <nav className={styles.sidebarNav}>
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/admin/dashboard' || link.to === '/admin/products' || link.to === '/admin/articles' || link.to === '/admin/seasons' || link.to === '/admin/orders' || link.to === '/admin/config' || link.to === '/admin/messages'}
              className={({ isActive }) =>
                `${styles.sidebarLink} ${isActive ? styles.sidebarLinkActive : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarAuthUser}>
            <div className={styles.sidebarAuthName}>
              {user
                ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email
                : 'Guest'}
            </div>
            <div className={styles.sidebarAuthEmail}>{user ? user.email : ''}</div>
          </div>
          <button className={`btn btn-secondary btn-block ${styles.logoutBtn}`} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>
      <main className={styles.adminShellMain}>
        <Outlet />
      </main>
    </div>
  );
}
