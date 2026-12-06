import { useEffect, useState } from 'react';
import { Boxes } from 'lucide-react';
import api from '../api/axios';

export default function AvailableStock() {
  const [stock, setStock]     = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ product_id: '', category: '' });

  function load(f = filters) {
    const params = {};
    if (f.product_id) params.product_id = f.product_id;
    if (f.category)   params.category   = f.category;
    setLoading(true);
    api.get('stock/available/', { params })
      .then(r => setStock(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    api.get('products/', { params: { is_active: 'true' } }).then(r => setProducts(r.data)).catch(() => {});
  }, []);

  const totalUnits = stock.reduce((s, v) => s + v.current_stock, 0);

  function stockCell(v) {
    if (v.current_stock === 0) return { cls: 'stock-zero', label: 'Out of Stock' };
    if (v.is_low_stock)        return { cls: 'stock-low',  label: 'Low Stock' };
    return { cls: 'stock-ok', label: 'In Stock' };
  }

  return (
    <div className="page-wrap">
      <div className="page-header">
        <div>
          <h1 className="page-title">Available Stock</h1>
          <p className="page-subtitle">Current stock levels for all active variants</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ padding: '14px 20px' }}>
          <div className="filter-bar">
            <select value={filters.product_id}
              onChange={e => setFilters(f => ({ ...f, product_id: e.target.value }))}>
              <option value="">All Products</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input type="text" placeholder="Category…" value={filters.category}
              onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
              style={{ maxWidth: 160 }} />
            <button className="btn btn-primary btn-sm" onClick={() => load(filters)}>Apply</button>
            <button className="btn btn-outline btn-sm" onClick={() => {
              const r = { product_id: '', category: '' };
              setFilters(r); load(r);
            }}>Clear</button>
          </div>
        </div>
      </div>

      {/* Summary */}
      {!loading && (
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div className="card" style={{ flex: 1, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Boxes size={20} color="#3b82f6" />
            <div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{stock.length}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Variants Shown</div>
            </div>
          </div>
          <div className="card" style={{ flex: 1, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Boxes size={20} color="#10b981" />
            <div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{totalUnits.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Total Units</div>
            </div>
          </div>
          <div className="card" style={{ flex: 1, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Boxes size={20} color="#f59e0b" />
            <div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{stock.filter(v => v.is_low_stock).length}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Low Stock Variants</div>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Size</th>
                  <th>Colour</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stock.length === 0 ? (
                  <tr><td colSpan={7}>
                    <div className="empty-state"><Boxes size={36} /><span>No stock data found</span></div>
                  </td></tr>
                ) : stock.map(v => {
                  const { cls, label } = stockCell(v);
                  const badgeCls = v.current_stock === 0 ? 'badge-danger' : v.is_low_stock ? 'badge-warning' : 'badge-success';
                  return (
                    <tr key={v.variant_id}>
                      <td className="sku-cell">{v.sku}</td>
                      <td style={{ fontWeight: 500 }}>{v.product_name}</td>
                      <td><span className="badge badge-muted">{v.category}</span></td>
                      <td>{v.size}</td>
                      <td>{v.colour}</td>
                      <td>
                        <span className={cls} style={{ fontSize: 16, fontWeight: 700 }}>{v.current_stock}</span>
                      </td>
                      <td><span className={`badge ${badgeCls}`}>{label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
