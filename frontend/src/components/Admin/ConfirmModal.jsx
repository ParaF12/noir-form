import { createContext, useContext, useState } from 'react';
import styles from './ConfirmModal.module.css';

const ModalContext = createContext(null);

export function ConfirmModalProvider({ children }) {
  const [modal, setModal] = useState(null);
  const openConfirm = (opts) =>
    new Promise((resolve) => {
      setModal({
        title: opts.title || 'Confirm',
        message: opts.message || 'Are you sure?',
        confirmLabel: opts.confirmLabel || 'Confirm',
        cancelLabel: opts.cancelLabel || 'Cancel',
        danger: !!opts.danger,
        resolve,
      });
    });
  const handleResolve = (result) => {
    const r = modal?.resolve;
    setModal(null);
    if (r) r(result);
  };
  return (
    <ModalContext.Provider value={{ openConfirm }}>
      {children}
      {modal && (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Confirm">
          <div className={styles.panel}>
            <div className={styles.title}>{modal.title}</div>
            <div className={styles.message}>{modal.message}</div>
            <div className={styles.actions}>
              <button
                type="button"
                className={`btn btn-secondary ${styles.btn}`}
                onClick={() => handleResolve(false)}
              >
                {modal.cancelLabel}
              </button>
              <button
                type="button"
                className={`btn ${modal.danger ? 'btn-primary' : 'btn-primary'} ${styles.btn}`}
                onClick={() => handleResolve(true)}
              >
                {modal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
}

export function useConfirmModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('useConfirmModal inside ConfirmModalProvider');
  return ctx;
}
