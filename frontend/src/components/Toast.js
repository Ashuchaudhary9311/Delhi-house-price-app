/**
 * Toast.js  –  Ephemeral success / error notification component.
 *
 * Usage:
 *   const [toast, setToast] = useState(null);
 *   setToast({ type: 'success', message: 'Done!' });
 *   <Toast toast={toast} onClose={() => setToast(null)} />
 */

import React, { useEffect } from 'react';
import './Toast.css';

export default function Toast({ toast, onClose }) {
  // Auto-dismiss after 4 seconds
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

  return (
    <div className={`toast toast--${toast.type}`}>
      <span className="toast-icon">{icons[toast.type] || 'ℹ️'}</span>
      <span className="toast-msg">{toast.message}</span>
      <button className="toast-close" onClick={onClose}>✕</button>
    </div>
  );
}
