import { useRef, useEffect, useState } from 'react';
import styles from './Accordion.module.css';

export default function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const panelRef = useRef(null);

  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.style.maxHeight = open
        ? `${panelRef.current.scrollHeight}px`
        : '0px';
    }
  }, [open, children]);

  return (
    <div className={styles.accordion}>
      <button
        type="button"
        className={`${styles.header} ${open ? styles.open : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className={styles.title}>{title}</span>
        <svg className={styles.icon} viewBox="0 0 24 24">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
      <div className={styles.panel} ref={panelRef}>
        <div className={styles['panel-inner']}>{children}</div>
      </div>
    </div>
  );
}
