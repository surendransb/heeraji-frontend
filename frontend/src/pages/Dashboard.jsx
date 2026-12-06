import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, Tooltip as PieTooltip,
} from 'recharts';
import { Package, Layers, AlertTriangle, IndianRupee } from 'lucide-react';
import api from '../api/axios';

const PIE_COLORS = ['#c9a84c','#3b82f6','#10b981','#8b5cf6','#ef4444','#f59e0b','#06b6d4'];

function fmt(n) { return Number(n || 0).toLocaleString('en-IN'); }
function fmtDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
}

export default function Dashboard() {
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    api.get('dashboard/')
      .then(r => setData(r.data))
      .catch(() => setError('Failed to load dashboard. Make sure the backend is running.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page-wrap">
      <div className="spinner-wrap"><div className="spinner" /><span>Loading dashboard…</span></div>
    </div>
  );

  if (error) return (
    <div className="page-wrap">
      <div className="alert-box error">{error}</div>
    </div>
  );

  const { summary, last_7_days, categories, low_stock_preview, recent_movements } = data;

  const barData = [
    { name: 'Last 7 Days', 'Stock In': last_7_days.stock_received, 'Stock Out': last_7_days.stock_issued },
  ];

  const pieData = (categories || []).map(c => ({ name: c.category, value: c.count }));

  return (
    <div className="page-wrap">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">HEERAJI Fashion LLP — Inventory Overview</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eff6ff' }}>
            <Package size={22} color="#3b82f6" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{fmt(summary.total_products)}</div>
            <div className="stat-label">Total Products</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#f5f3ff' }}>
            <Layers size={22} color="#8b5cf6" />
          </div>
          <div className="stat-info">
            <div className="stat-value">{fmt(summary.total_variants)}</div>
            <div className="stat-label">Total Variants</div>
          </div>
        </div>

        <div className="stat-card clickable" onClick={() => navigate('/stock/low-stock')}>
          <div className="stat-icon" style={{ background: '#fffbeb' }}>
            <AlertTriangle size={22} color="#f59e0b" />
          </div>
          <div className="stat-info">
            <div className="stat-value" style={{ color: summary.low_stock_count > 0 ? '#f59e0b' : undefined }}>
              {fmt(summary.low_stock_count)}
            </div>
            <div className="stat-label">Low Stock Alerts</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5' }}>
            <IndianRupee size={22} color="#10b981" />
          </div>
          <div className="stat-info">
            <div className="stat-value" style={{ fontSize: 18 }}>₹{fmt(summary.total_stock_value)}</div>
            <div className="stat-label">Total Stock Value</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-row">
        {/* Bar chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Last 7 Days Activity</span>
          </div>
          <div className="card-body" style={{ padding: '16px' }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Stock In"  fill="#10b981" radius={[4,4,0,0]} />
                <Bar dataKey="Stock Out" fill="#ef4444" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Products by Category</span>
          </div>
          <div className="card-body" style={{ padding: '16px' }}>
            {pieData.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>No categories yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80}
                    dataKey="value" label={({ name, value }) => `${name} (${value})`}
                    labelLine={false} fontSize={11}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <PieTooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Tables row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Low stock preview */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Low Stock Preview</span>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/stock/low-stock')}>
              View All
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Size</th>
                  <th>Colour</th>
                  <th>Stock</th>
                  <th>Threshold</th>
                </tr>
              </thead>
              <tbody>
                {(low_stock_preview || []).length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>All stock levels are healthy</td></tr>
                ) : (low_stock_preview || []).map((v, i) => (
                  <tr key={i}>
                    <td className="sku-cell">{v.sku}</td>
                    <td>{v.product_name}</td>
                    <td>{v.size}</td>
                    <td>{v.colour}</td>
                    <td className={v.current_stock === 0 ? 'stock-zero' : 'stock-low'}>{v.current_stock}</td>
                    <td>{v.threshold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent movements */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Movements</span>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/stock/movements')}>
              View All
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {(recent_movements || []).length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>No movements yet</td></tr>
                ) : (recent_movements || []).map((m, i) => (
                  <tr key={i}>
                    <td className="sku-cell">{m.variant}</td>
                    <td>
                      <span className={`badge ${m.movement_type === 'IN' ? 'badge-success' : 'badge-danger'}`}>
                        {m.movement_type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{m.quantity}</td>
                    <td style={{ color: '#64748b' }}>{fmtDate(m.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
