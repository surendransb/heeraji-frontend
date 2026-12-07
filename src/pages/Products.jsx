import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, Package } from 'lucide-react';
import api from '../api/axios';
import { toast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';

const EMPTY_FORM = {
  name: '', product_code: '', category: '', selling_price: '',
  description: '', is_active: true,
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm]       = useState(EMPTY_FORM);
  const [saving, setSaving]   = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  function load() {
    setLoading(true);
    api.get('products/').then(r => setProducts(r.data)).catch(() => {}).finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  function openAdd() {
    setEditProduct(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  }

  function openEdit(p) {
    setEditProduct(p);
    setForm({
      name: p.name, product_code: p.product_code, category: p.category,
      selling_price: p.selling_price, description: p.description || '', is_active: p.is_active,
    });
    setShowModal(true);
  }

  function closeModal() { setShowModal(false); setEditProduct(null); setForm(EMPTY_FORM); }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editProduct) {
        await api.put(`products/${editProduct.id}/`, form);
        toast('Product updated successfully.');
      } else {
        await api.post('products/', form);
        toast('Product created successfully.');
      }
      closeModal();
      load();
    } catch (err) {
      const d = err.response?.data;
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to save product.';
      toast(msg, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    const p = confirmTarget;
    setConfirmTarget(null);
    try {
      await api.put(`products/${p.id}/`, { is_active: false });
      toast(`"${p.name}" deactivated.`);
      load();
    } catch {
      toast('Failed to deactivate product.', 'error');
    }
  }

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.product_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-wrap">
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage product catalogue and codes</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={15} /> Add Product
        </button>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 16, maxWidth: 320 }}>
        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
        <input
          type="text"
          placeholder="Search by name or code…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ paddingLeft: 32 }}
        />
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
                  <th>Product Code</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Selling Price</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state">
                        <Package size={36} />
                        <span>No products found</span>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map(p => (
                  <tr key={p.id}>
                    <td className="sku-cell">{p.product_code}</td>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td>{p.category}</td>
                    <td>₹{Number(p.selling_price).toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`badge ${p.is_active ? 'badge-success' : 'badge-muted'}`}>
                        {p.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEdit(p)}>
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-ghost btn-icon" title="Deactivate"
                          style={{ color: '#ef4444' }} onClick={() => setConfirmTarget(p)}>
                          <Trash2 size={14} />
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
              <span className="modal-title">{editProduct ? 'Edit Product' : 'Add Product'}</span>
              <button className="modal-close" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
                  <div className="form-group">
                    <label className="form-label">Name <span className="required">*</span></label>
                    <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Silk Kurta" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Product Code <span className="required">*</span></label>
                    <input required value={form.product_code} onChange={e => setForm(f => ({ ...f, product_code: e.target.value }))} placeholder="e.g. SK-001" disabled={!!editProduct} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category <span className="required">*</span></label>
                    <input required value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="e.g. Ethnic Wear" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Selling Price (₹) <span className="required">*</span></label>
                    <input required type="number" min="0" step="0.01" value={form.selling_price} onChange={e => setForm(f => ({ ...f, selling_price: e.target.value }))} placeholder="0.00" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description…" rows={3} />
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
                  {saving ? 'Saving…' : editProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Deactivate Product"
        message={`Are you sure you want to deactivate "${confirmTarget?.name}"? All its variants will also be deactivated.`}
        confirmLabel="Deactivate"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
