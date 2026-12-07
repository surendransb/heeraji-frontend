import { useEffect, useRef, useState } from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';

let _addToast = null;

export function toast(msg, type = 'success') {
  if (_addToast) _addToast(msg, type);
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  useEffect(() => {
    _addToast = (msg, type) => {
      const id = ++idRef.current;
      setToasts(prev => [...prev, { id, msg, type }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2000);
    };
    return () => { _addToast = null; };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed', top: 20, right: 20, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 10,
      pointerEvents: 'none',
    }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          display: 'flex', alignItems: 'flex-start', gap: 10,
          background: t.type === 'error' ? '#fef2f2' : '#f0fdf4',
          border: `1px solid ${t.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
          borderLeft: `4px solid ${t.type === 'error' ? '#ef4444' : '#22c55e'}`,
          borderRadius: 8, padding: '12px 16px', minWidth: 280, maxWidth: 380,
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          animation: 'slideIn 0.2s ease',
          pointerEvents: 'auto',
        }}>
          {t.type === 'error'
            ? <XCircle size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: 1 }} />
            : <CheckCircle size={16} color="#22c55e" style={{ flexShrink: 0, marginTop: 1 }} />
          }
          <span style={{ flex: 1, fontSize: 13, fontWeight: 500,
            color: t.type === 'error' ? '#991b1b' : '#166534', lineHeight: 1.4 }}>
            {t.msg}
          </span>
        </div>
      ))}
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(40px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
