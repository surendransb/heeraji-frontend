import { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Layers, X, Image, Star, Trash2, Upload } from 'lucide-react';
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
      {onClose && (
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function stockClass(variant) {
  if (variant.current_stock === 0) return 'stock-zero';
  if (variant.current_stock <= variant.low_stock_threshold) return 'stock-low';
  return 'stock-ok';
}

/* Round avatar — shows primary image or first letter of product name */
function VariantAvatar({ imageUrl, productName }) {
  const letter = (productName || '?').charAt(0).toUpperCase();
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt="variant"
        style={{
          width: 38, height: 38, borderRadius: '50%',
          objectFit: 'cover', border: '2px solid var(--border)',
          display: 'block',
        }}
        onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
      />
    );
  }
  return (
    <div style={{
      width: 38, height: 38, borderRadius: '50%',
      background: 'var(--primary)', color: '#c9a84c',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 800, fontSize: 15, flexShrink: 0,
      border: '2px solid var(--border)',
    }}>
      {letter}
    </div>
  );
}

export default function Variants() {
  const [variants, setVariants]   = useState([]);
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filters, setFilters]     = useState({ product_id: '', size: '', colour: '', low_stock: false });
  const [showModal, setShowModal] = useState(false);
  const [editVariant, setEditVariant] = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving]       = useState(false);
  const [alert, setAlert]         = useState({ type: '', msg: '' });
  const addFileRef = useRef(null);

  /* ── Image modal state ── */
  const [imageVariant, setImageVariant] = useState(null);
  const [images, setImages]             = useState([]);
  const [imgLoading, setImgLoading]     = useState(false);
  const [uploading, setUploading]       = useState(false);
  const [imgAlert, setImgAlert]         = useState({ type: '', msg: '' });
  const fileRef = useRef(null);

  function loadVariants(f = filters) {
    const params = {};
    if (f.product_id) params.product_id = f.product_id;
    if (f.size)       params.size = f.size;
    if (f.colour)     params.colour = f.colour;
    if (f.low_stock)  params.low_stock = 'true';
    setLoading(true);
    api.get('variants/', { params })
      .then(r => setVariants(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadVariants();
    api.get('products/', { params: { is_active: 'true' } }).then(r => setProducts(r.data)).catch(() => {});
  }, []);

  function openAdd() {
    setEditVariant(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview(null);
    setShowModal(true);
  }

  function openEdit(v) {
    setEditVariant(v);
    setForm({
      product: v.product, sku: v.sku, size: v.size, colour: v.colour,
      low_stock_threshold: v.low_stock_threshold, is_active: v.is_active,
    });
    setImageFile(null);
    setImagePreview(v.primary_image || null);
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false); setEditVariant(null);
    setForm(EMPTY_FORM); setImageFile(null); setImagePreview(null);
  }

  function onFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form };
    if (!payload.sku) delete payload.sku;
    try {
      let variantId;
      if (editVariant) {
        await api.put(`variants/${editVariant.id}/`, payload);
        variantId = editVariant.id;
        setAlert({ type: 'success', msg: 'Variant updated successfully.' });
      } else {
        const res = await api.post('variants/', payload);
        variantId = res.data.id;
        setAlert({ type: 'success', msg: 'Variant created successfully.' });
      }

      /* Upload image if a new file was selected */
      if (imageFile && variantId) {
        const fd = new FormData();
        fd.append('image', imageFile);
        fd.append('variant', variantId);
        fd.append('is_primary', 'true');
        try {
          await api.post(`variants/${variantId}/images/`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } catch {
          setAlert({ type: 'success', msg: 'Variant saved. Image upload failed — try again from the image icon.' });
        }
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

  /* ── Image modal handlers ── */
  function openImages(v) {
    setImageVariant(v);
    setImages([]);
    setImgAlert({ type: '', msg: '' });
    setImgLoading(true);
    api.get(`variants/${v.id}/images/`)
      .then(r => setImages(r.data))
      .catch(() => setImgAlert({ type: 'error', msg: 'Failed to load images.' }))
      .finally(() => setImgLoading(false));
  }

  function closeImageModal() { setImageVariant(null); setImages([]); }

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setImgAlert({ type: '', msg: '' });
    const fd = new FormData();
    fd.append('image', file);
    fd.append('variant', imageVariant.id);
    fd.append('is_primary', images.length === 0 ? 'true' : 'false');
    try {
      const res = await api.post(`variants/${imageVariant.id}/images/`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImages(prev => [...prev, res.data]);
      setImgAlert({ type: 'success', msg: 'Image uploaded.' });
      loadVariants();
    } catch {
      setImgAlert({ type: 'error', msg: 'Upload failed. Only JPG/PNG allowed.' });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSetPrimary(imgId) {
    try {
      const res = await api.put(`variants/images/${imgId}/`);
      setImages(prev => prev.map(i => ({ ...i, is_primary: i.id === res.data.id })));
      loadVariants();
    } catch {
      setImgAlert({ type: 'error', msg: 'Failed to set primary image.' });
    }
  }

  async function handleDeleteImage(imgId) {
    if (!window.confirm('Delete this image?')) return;
    try {
      await api.delete(`variants/images/${imgId}/`);
      setImages(prev => prev.filter(i => i.id !== imgId));
      setImgAlert({ type: 'success', msg: 'Image deleted.' });
      loadVariants();
    } catch {
      setImgAlert({ type: 'error', msg: 'Failed to delete image.' });
    }
  }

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
                  <th style={{ width: 56 }}>Image</th>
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
                  <tr><td colSpan={9}>
                    <div className="empty-state"><Layers size={36} /><span>No variants found</span></div>
                  </td></tr>
                ) : variants.map(v => {
                  const productName = products.find(p => p.id === v.product)?.name || '';
                  return (
                    <tr key={v.id}>
                      <td style={{ padding: '8px 12px' }}>
                        <VariantAvatar imageUrl={v.primary_image} productName={productName} />
                      </td>
                      <td className="sku-cell">{v.sku}</td>
                      <td>{productName || `#${v.product}`}</td>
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
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                          <button className="btn btn-ghost btn-icon" title="Manage Images" onClick={() => openImages(v)}>
                            <Image size={14} />
                          </button>
                          <button className="btn btn-ghost btn-icon" title="Edit Variant" onClick={() => openEdit(v)}>
                            <Pencil size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Add / Edit Variant Modal ── */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{editVariant ? 'Edit Variant' : 'Add Variant'}</span>
              <button className="modal-close" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">

                {/* ── Image upload in modal ── */}
                <div className="form-group">
                  <label className="form-label">Product Image <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></label>
                  <div
                    style={{
                      border: '2px dashed var(--border)', borderRadius: 10,
                      padding: '16px', display: 'flex', alignItems: 'center', gap: 16,
                      background: '#f8fafc', cursor: 'pointer',
                    }}
                    onClick={() => addFileRef.current?.click()}
                  >
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="preview"
                        style={{ width: 64, height: 64, borderRadius: 8, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--border)' }}
                      />
                    ) : (
                      <div style={{
                        width: 64, height: 64, borderRadius: 8, background: '#e2e8f0',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        <Upload size={22} color="#94a3b8" />
                      </div>
                    )}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>
                        {imagePreview ? 'Click to change image' : 'Click to upload image'}
                      </div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>JPG, PNG supported</div>
                    </div>
                    <input
                      ref={addFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: 'none' }}
                      onChange={onFileSelect}
                    />
                  </div>
                  {imagePreview && (
                    <button
                      type="button"
                      style={{ marginTop: 6, fontSize: 12, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      onClick={() => { setImageFile(null); setImagePreview(null); if (addFileRef.current) addFileRef.current.value = ''; }}
                    >
                      Remove image
                    </button>
                  )}
                </div>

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

      {/* ── Image Management Modal ── */}
      {imageVariant && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeImageModal()}>
          <div className="modal" style={{ maxWidth: 640, width: '95vw' }}>
            <div className="modal-header">
              <div>
                <span className="modal-title">Images — {imageVariant.sku}</span>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                  {imageVariant.size} / {imageVariant.colour}
                </div>
              </div>
              <button className="modal-close" onClick={closeImageModal}><X size={18} /></button>
            </div>

            <div className="modal-body">
              <Alert type={imgAlert.type} msg={imgAlert.msg} onClose={() => setImgAlert({ type: '', msg: '' })} />

              {/* Upload area */}
              <div
                style={{
                  border: '2px dashed var(--border)', borderRadius: 10,
                  padding: '20px 24px', textAlign: 'center', marginBottom: 20,
                  background: '#f8fafc', cursor: 'pointer',
                }}
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={28} color="#94a3b8" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 14, color: '#64748b', fontWeight: 500 }}>
                  {uploading ? 'Uploading…' : 'Click to upload image'}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>JPG, PNG supported</div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: 'none' }}
                  onChange={handleUpload}
                  disabled={uploading}
                />
              </div>

              {/* Images grid */}
              {imgLoading ? (
                <div className="spinner-wrap"><div className="spinner" /></div>
              ) : images.length === 0 ? (
                <div className="empty-state" style={{ padding: '20px 0' }}>
                  <Image size={36} color="#94a3b8" />
                  <span style={{ color: '#94a3b8' }}>No images uploaded yet</span>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
                  {images.map(img => (
                    <div key={img.id} style={{
                      position: 'relative', borderRadius: 10,
                      border: img.is_primary ? '2px solid var(--accent)' : '2px solid var(--border)',
                      overflow: 'hidden', background: '#f1f5f9',
                    }}>
                      <img
                        src={img.image}
                        alt="variant"
                        style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block' }}
                      />
                      {img.is_primary && (
                        <div style={{
                          position: 'absolute', top: 6, left: 6,
                          background: 'var(--accent)', color: '#fff',
                          borderRadius: 4, padding: '2px 6px', fontSize: 10, fontWeight: 700,
                          display: 'flex', alignItems: 'center', gap: 3,
                        }}>
                          <Star size={9} fill="#fff" /> Primary
                        </div>
                      )}
                      <div style={{
                        display: 'flex', justifyContent: 'space-between',
                        padding: '6px 8px', background: '#fff', borderTop: '1px solid var(--border)',
                      }}>
                        {!img.is_primary ? (
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Set as primary"
                            onClick={() => handleSetPrimary(img.id)}
                            style={{ fontSize: 11, padding: '3px 8px' }}
                          >
                            <Star size={12} /> Primary
                          </button>
                        ) : (
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>Main photo</span>
                        )}
                        <button
                          className="btn btn-ghost btn-icon"
                          title="Delete"
                          onClick={() => handleDeleteImage(img.id)}
                          style={{ color: '#ef4444' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={closeImageModal}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
