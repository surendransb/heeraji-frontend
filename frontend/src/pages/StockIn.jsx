import { useEffect, useState } from 'react';
import { PackagePlus, CheckCircle, XCircle, ArrowDownCircle } from 'lucide-react';
import api from '../api/axios';

const EMPTY = { variant: '', quantity: '', reference: '', remarks: '' };

export default function StockIn() {
  const [variants,   setVariants]   = useState([]);
  const [form,       setForm]       = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [success,    setSuccess]    = useState('');
  const [error,      setError]      = useState('');
  useEffect(() => {
    api.get('variants/', { params: { is_active: 'true' } }).then(r => setVariants(r.data)).catch(() => {});
  }, []);

  const sel = variants.find(v => String(v.id) === String(form.variant));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true); setSuccess(''); setError('');
    try {
      const res = await api.post('stock/receive/', {
        variant: form.variant, quantity: Number(form.quantity),
        reference: form.reference, remarks: form.remarks,
      });
      setSuccess(`Stock received successfully. New stock: ${res.data.current_stock} units.`);
      setForm(EMPTY);
      api.get('variants/', { params: { is_active: 'true' } }).then(r => setVariants(r.data));
    } catch (err) {
      const d = err.response?.data;
      setError(typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to receive stock.');
    } finally { setSubmitting(false); }
  }

  return (
    <div className="page-wrap">

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <PackagePlus size={22} color="#10b981" /> Receive Stock
          </h1>
          <p className="page-subtitle">Record incoming stock for a product variant</p>
        </div>
      </div>

      {/* ── Form Card ── */}
      <div className="card" style={{ marginBottom: 32 }}>

        {/* Card Header */}
        <div style={{
          padding: '14px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: '#ecfdf5',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ArrowDownCircle size={16} color="#10b981" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>Stock In Entry</span>
        </div>

        <div style={{ padding: '28px 32px' }}>

          {/* Alerts */}
          {success && (
            <div className="alert-box success" style={{ marginBottom: 24 }}>
              <CheckCircle size={15} /> <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="alert-box error" style={{ marginBottom: 24 }}>
              <XCircle size={15} /> <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* ── Row 1: SKU | Quantity ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
              <div className="form-group">
                <label className="form-label">SKU <span className="required">*</span></label>
                <select required value={form.variant}
                  onChange={e => setForm(f => ({ ...f, variant: e.target.value }))}>
                  <option value="">— Select SKU —</option>
                  {variants.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.sku} | {v.size} / {v.colour}
                    </option>
                  ))}
                </select>
                {/* Variant info below SKU */}
                {sel && (
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)',
                    display: 'flex', gap: 12 }}>
                    <span>Size: <strong style={{ color: 'var(--text)' }}>{sel.size}</strong></span>
                    <span>Colour: <strong style={{ color: 'var(--text)' }}>{sel.colour}</strong></span>
                    <span>Stock: <strong style={{
                      color: sel.current_stock === 0 ? '#ef4444'
                        : sel.current_stock <= sel.low_stock_threshold ? '#f59e0b' : '#10b981'
                    }}>{sel.current_stock}</strong></span>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Quantity Received <span className="required">*</span></label>
                <input type="number" required min="1"
                  value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                  placeholder="Enter quantity"
                />
                {sel && form.quantity > 0 && (
                  <div style={{ marginTop: 6, fontSize: 12, color: '#10b981', fontWeight: 600 }}>
                    After entry: {sel.current_stock + Number(form.quantity)} units
                  </div>
                )}
              </div>
            </div>

            {/* ── Row 2: Reference | Remarks ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
              <div className="form-group">
                <label className="form-label">Reference / Invoice No.</label>
                <input value={form.reference}
                  onChange={e => setForm(f => ({ ...f, reference: e.target.value }))}
                  placeholder="e.g. PO-2025-001"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <input value={form.remarks}
                  onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                  placeholder="e.g. First batch arrival"
                />
              </div>
            </div>

            {/* ── Divider + Buttons ── */}
            <div style={{ borderTop: '1px solid var(--border)', margin: '8px 0 20px' }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-outline"
                onClick={() => { setForm(EMPTY); setSuccess(''); setError(''); }}>
                Clear
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}
                style={{ minWidth: 170, justifyContent: 'center' }}>
                <PackagePlus size={15} />
                {submitting ? 'Saving…' : 'Save Stock Entry'}
              </button>
            </div>

          </form>
        </div>
      </div>

    </div>
  );
}
