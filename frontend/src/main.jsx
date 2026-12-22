import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { AdminAuthProvider } from './context/AdminAuthContext.jsx';
import { ConfirmModalProvider } from './components/Admin/ConfirmModal.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AdminAuthProvider>
      <ConfirmModalProvider>
        <App />
      </ConfirmModalProvider>
    </AdminAuthProvider>
  </StrictMode>,
);
