import { useEffect, useState } from 'react';
import { Plus, Pencil, Layers, X } from 'lucide-react';
import api from '../api/axios';

const EMPTY_FORM = {
  product: '', sku: '', size: '', colour: '',
  low_stock_threshold: 5, is_active: true,
};

function Alert({ type, msg, onClose }) {
  if (!msg) return null;
  return (
    <div className={`alert-box ${type}`} style={{ marginBottom: 16 }}>
      <span style={{ flex: 1 }}>{msg}</span>
      {onClose && <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}><X size={14} /></button>}
    </div>
  );
}

function stockClass(variant) {
  if (variant.current_stock === 0) return 'stock-zero';
  if (variant.current_stock <= variant.low_stock_threshold) return 'stock-low';
  return 'stock-ok';
}

export default function Variants() {
  const [variants, setVariants] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filters, setFilters]   = useState({ product_id: '', size: '', colour: '', low_stock: false });
  const [showModal, setShowModal] = useState(false);
  const [editVariant, setEditVariant] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: '', msg: '' });

  function loadVariants(f = filters) {
    const params = {};
    if (f.product_id) params.product_id = f.product_id;
    if (f.size)       params.size = f.size;
    if (f.colour)     params.colour = f.colour;
    if (f.low_stock)  params.low_stock = 'true';
    setLoading(true);
    api.get('variants/', { params }).then(r => setVariants(r.data)).catch(() => {}).finally(() => setLoading(false));
  }

  useEffect(() => {
    loadVariants();
    api.get('products/', { params: { is_active: 'true' } }).then(r => setProducts(r.data)).catch(() => {});
  }, []);

  function openAdd() {
    setEditVariant(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  }

  function openEdit(v) {
    setEditVariant(v);
    setForm({
      product: v.product, sku: v.sku, size: v.size, colour: v.colour,
      low_stock_threshold: v.low_stock_threshold, is_active: v.is_active,
    });
    setShowModal(true);
  }

  function closeModal() { setShowModal(false); setEditVariant(null); setForm(EMPTY_FORM); }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form };
    if (!payload.sku) delete payload.sku;
    try {
      if (editVariant) {
        await api.put(`variants/${editVariant.id}/`, payload);
        setAlert({ type: 'success', msg: 'Variant updated successfully.' });
      } else {
        await api.post('variants/', payload);
        setAlert({ type: 'success', msg: 'Variant created successfully.' });
      }
      closeModal();
      loadVariants();
    } catch (err) {
      const d = err.response?.data;
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to save variant.';
      setAlert({ type: 'error', msg });
    } finally {
      setSaving(false);
    }
  }

  function applyFilters() { loadVariants(filters); }

  return (
    <div className="page-wrap">
      <div className="page-header">
        <div>
          <h1 className="page-title">Variants</h1>
          <p className="page-subtitle">Size & colour variations with SKU management</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={15} /> Add Variant
        </button>
      </div>

      <Alert type={alert.type} msg={alert.msg} onClose={() => setAlert({ type: '', msg: '' })} />

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ padding: '14px 20px' }}>
          <div className="filter-bar">
            <select value={filters.product_id} onChange={e => setFilters(f => ({ ...f, product_id: e.target.value }))}>
              <option value="">All Products</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.product_code})</option>)}
            </select>
            <input type="text" placeholder="Size…" value={filters.size}
              onChange={e => setFilters(f => ({ ...f, size: e.target.value }))} style={{ maxWidth: 100 }} />
            <input type="text" placeholder="Colour…" value={filters.colour}
              onChange={e => setFilters(f => ({ ...f, colour: e.target.value }))} style={{ maxWidth: 120 }} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              <input type="checkbox" checked={filters.low_stock}
                onChange={e => setFilters(f => ({ ...f, low_stock: e.target.checked }))} />
              Low Stock Only
            </label>
            <button className="btn btn-primary btn-sm" onClick={applyFilters}>Apply</button>
            <button className="btn btn-outline btn-sm" onClick={() => {
              const reset = { product_id: '', size: '', colour: '', low_stock: false };
              setFilters(reset);
              loadVariants(reset);
            }}>Clear</button>
          </div>
        </div>
      </div>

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
                  <th>Size</th>
                  <th>Colour</th>
                  <th>Stock</th>
                  <th>Threshold</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {variants.length === 0 ? (
                  <tr><td colSpan={8}>
                    <div className="empty-state"><Layers size={36} /><span>No variants found</span></div>
                  </td></tr>
                ) : variants.map(v => (
                  <tr key={v.id}>
                    <td className="sku-cell">{v.sku}</td>
                    <td>{products.find(p => p.id === v.product)?.name || `#${v.product}`}</td>
                    <td><span className="badge badge-muted">{v.size}</span></td>
                    <td>{v.colour}</td>
                    <td className={stockClass(v)} style={{ fontWeight: 700, fontSize: 15 }}>{v.current_stock}</td>
                    <td style={{ color: '#64748b' }}>{v.low_stock_threshold}</td>
                    <td>
                      <span className={`badge ${v.is_active ? 'badge-success' : 'badge-muted'}`}>
                        {v.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(v)}>
                          <Pencil size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{editVariant ? 'Edit Variant' : 'Add Variant'}</span>
              <button className="modal-close" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Product <span className="required">*</span></label>
                  <select required value={form.product} onChange={e => setForm(f => ({ ...f, product: e.target.value }))} disabled={!!editVariant}>
                    <option value="">— Select Product —</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.product_code})</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
                  <div className="form-group">
                    <label className="form-label">Size <span className="required">*</span></label>
                    <input required value={form.size} onChange={e => setForm(f => ({ ...f, size: e.target.value }))} placeholder="e.g. M, L, XL, 38" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Colour <span className="required">*</span></label>
                    <input required value={form.colour} onChange={e => setForm(f => ({ ...f, colour: e.target.value }))} placeholder="e.g. Red, Navy Blue" />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
                  <div className="form-group">
                    <label className="form-label">SKU <span style={{ color: '#94a3b8', fontWeight: 400, textTransform: 'none' }}>(optional)</span></label>
                    <input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="Auto-generated if blank" disabled={!!editVariant} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Low Stock Threshold</label>
                    <input type="number" min="0" value={form.low_stock_threshold}
                      onChange={e => setForm(f => ({ ...f, low_stock_threshold: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Active</label>
                  <div className="toggle-group">
                    <label className="toggle">
                      <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                      <span className="toggle-slider" />
                    </label>
                    <span style={{ fontSize: 13, color: '#64748b' }}>{form.is_active ? 'Active' : 'Inactive'}</span>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editVariant ? 'Update Variant' : 'Create Variant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
