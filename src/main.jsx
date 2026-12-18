import React, { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const AdminPage = lazy(() => import('./admin/AdminPage'));
const isAdmin = window.location.pathname.replace(/\/+$/, '') === '/admin';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isAdmin ? <Suspense fallback={<p className="status">…</p>}><AdminPage /></Suspense> : <App />}
  </React.StrictMode>
);
