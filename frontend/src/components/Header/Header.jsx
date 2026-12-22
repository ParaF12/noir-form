import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import styles from './Header.module.css';

const navLinks = [
  { to: '/shop', label: 'Shop' },
  { to: '/season', label: 'Season' },
  { to: '/about', label: 'About' },
  { to: '/client-services', label: 'Client Services' },
  { to: '/journal', label: 'Journal' },
];

export default function Header({ onOpenSearch }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const go = (path) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles['header-inner']}`}>
          <button
            className={`${styles['header-mobile-menu-btn']}`}
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <svg className={styles['header-icon']} viewBox="0 0 24 24">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <nav className={styles['header-desktop-nav']}>
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `${styles['header-link']} ${isActive ? styles['active'] : ''}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <Link to="/" className={styles['header-logo']} onClick={() => window.scrollTo(0, 0)}>
            NOIR FORM
          </Link>

          <div className={styles['header-actions']}>
            <button
              className={styles['header-action-btn']}
              onClick={onOpenSearch}
              aria-label="Search"
            >
              <svg className={styles['header-icon']} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
            <Link
              to="/cart"
              className={styles['header-action-btn']}
              aria-label="Cart"
            >
              <svg className={styles['header-icon']} viewBox="0 0 24 24">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
              {itemCount > 0 && (
                <span className={styles['header-cart-count']}>{itemCount}</span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <div className={`${styles['mobile-drawer']} ${mobileOpen ? styles['open'] : ''}`}>
        <div
          className={styles['mobile-drawer-overlay']}
          onClick={() => setMobileOpen(false)}
        />
        <div className={styles['mobile-drawer-panel']} role="dialog">
          <button
            className={styles['mobile-drawer-close']}
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          >
            <svg className={styles['header-icon']} viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <nav className={styles['mobile-drawer-nav']}>
            <button className={styles['mobile-drawer-link']} onClick={() => go('/')}>Home</button>
            <button className={styles['mobile-drawer-link']} onClick={() => go('/shop')}>Shop</button>
            <button className={styles['mobile-drawer-link']} onClick={() => go('/season')}>Season</button>
            <button className={styles['mobile-drawer-link']} onClick={() => go('/about')}>About</button>
            <button className={styles['mobile-drawer-link']} onClick={() => go('/client-services')}>Client Services</button>
            <button className={styles['mobile-drawer-link']} onClick={() => go('/journal')}>Journal</button>
          </nav>
        </div>
      </div>
    </>
  );
}
