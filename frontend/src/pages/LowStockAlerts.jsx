import { useEffect, useState } from 'react';
import { AlertTriangle, PackagePlus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function LowStockAlerts() {
  const [data, setData]       = useState({ count: 0, alerts: [] });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  function load() {
    setLoading(true);
    api.get('stock/low-stock/')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="page-wrap">
      <div className="spinner-wrap"><div className="spinner" /><span>Loading alerts…</span></div>
    </div>
  );

  const { count, alerts } = data;

  return (
    <div className="page-wrap">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={24} color="#f59e0b" />
              Low Stock Alerts
              {count > 0 && (
                <span className="badge badge-warning" style={{ fontSize: 13, padding: '3px 10px' }}>{count}</span>
              )}
            </h1>
            <p className="page-subtitle">Variants that need restocking</p>
          </div>
        </div>
        <button className="btn btn-outline" onClick={load}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Alert banner */}
      {count > 0 ? (
        <div className="alert-box warning" style={{ marginBottom: 24, fontSize: 14 }}>
          <AlertTriangle size={16} />
          <span>
            <strong>{count} variant{count !== 1 ? 's' : ''}</strong> need restocking.
            {alerts.filter(a => a.out_of_stock).length > 0 && (
              <> &nbsp;·&nbsp; <strong style={{ color: '#dc2626' }}>{alerts.filter(a => a.out_of_stock).length} out of stock.</strong></>
            )}
          </span>
        </div>
      ) : (
        <div className="alert-box success" style={{ marginBottom: 24, fontSize: 14 }}>
          <span>All stock levels are healthy. No restocking needed.</span>
        </div>
      )}

      {/* Cards grid */}
      {alerts.length === 0 ? (
        <div className="empty-state" style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 60 }}>
          <AlertTriangle size={48} color="#d1d5db" />
          <span style={{ fontSize: 16 }}>No low stock alerts</span>
        </div>
      ) : (
        <div className="alert-cards-grid">
          {alerts.map(v => (
            <div key={v.variant_id} className={`alert-card ${v.out_of_stock ? 'out-of-stock' : 'low-stock'}`}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 14, fontWeight: 700, color: '#1e293b' }}>
                    {v.sku}
                  </div>
                  <div style={{ fontSize: 13, color: '#475569', marginTop: 2, fontWeight: 500 }}>{v.product_name}</div>
                </div>
                <span className={`badge ${v.out_of_stock ? 'badge-danger' : 'badge-warning'}`} style={{ flexShrink: 0, fontSize: 10, padding: '3px 8px' }}>
                  {v.out_of_stock ? 'OUT OF STOCK' : 'LOW STOCK'}
                </span>
              </div>

              {/* Size / Colour */}
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="badge badge-muted">Size: {v.size}</span>
                <span className="badge badge-muted">{v.colour}</span>
              </div>

              {/* Stock info */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 4 }}>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.7)', borderRadius: 8, padding: '8px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: v.out_of_stock ? '#ef4444' : '#f59e0b', lineHeight: 1 }}>
                    {v.current_stock}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>Current</div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.7)', borderRadius: 8, padding: '8px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#64748b', lineHeight: 1 }}>{v.low_stock_threshold}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>Threshold</div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.7)', borderRadius: 8, padding: '8px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#3b82f6', lineHeight: 1 }}>{v.shortage}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>Shortage</div>
                </div>
              </div>

              {/* Action */}
              <button
                className="btn btn-primary btn-sm"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => navigate('/stock/receive')}
              >
                <PackagePlus size={13} /> Receive Stock
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
