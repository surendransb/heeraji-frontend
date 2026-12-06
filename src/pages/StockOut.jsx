import { useEffect, useState } from 'react';
import { PackageMinus, CheckCircle, XCircle, AlertTriangle, ArrowUpCircle } from 'lucide-react';
import api from '../api/axios';

const EMPTY = { variant: '', quantity: '', reference: '', remarks: '' };

export default function StockOut() {
  const [variants,   setVariants]   = useState([]);
  const [form,       setForm]       = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [success,    setSuccess]    = useState('');
  const [error,      setError]      = useState('');
  const [stockInfo,  setStockInfo]  = useState(null);
  useEffect(() => {
    api.get('variants/', { params: { is_active: 'true' } }).then(r => setVariants(r.data)).catch(() => {});
  }, []);

  const sel = variants.find(v => String(v.id) === String(form.variant));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true); setSuccess(''); setError(''); setStockInfo(null);
    try {
      const res = await api.post('stock/issue/', {
        variant: form.variant, quantity: Number(form.quantity),
        reference: form.reference, remarks: form.remarks,
      });
      setSuccess(`Stock issued successfully. Remaining stock: ${res.data.current_stock} units.`);
      setForm(EMPTY);
      api.get('variants/', { params: { is_active: 'true' } }).then(r => setVariants(r.data));
    } catch (err) {
      const d = err.response?.data;
      if (d?.available !== undefined) {
        setStockInfo({ available: d.available, requested: d.requested });
        setError(d.detail || 'Insufficient stock.');
      } else {
        setError(typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to issue stock.');
      }
    } finally { setSubmitting(false); }
  }

  const afterStock = sel && form.quantity > 0 ? sel.current_stock - Number(form.quantity) : null;

  return (
    <div className="page-wrap">

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <PackageMinus size={22} color="#ef4444" /> Issue Stock
          </h1>
          <p className="page-subtitle">Record outgoing stock for a product variant</p>
        </div>
      </div>

      {/* ── Form Card ── */}
      <div className="card" style={{ marginBottom: 32 }}>

        {/* Card Header */}
        <div style={{
          padding: '14px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: '#fef2f2',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ArrowUpCircle size={16} color="#ef4444" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>Stock Out Entry</span>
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
              <XCircle size={15} />
              <div>
                <div>{error}</div>
                {stockInfo && (
                  <div style={{ marginTop: 5, fontSize: 12 }}>
                    Available: <strong>{stockInfo.available}</strong> units &nbsp;·&nbsp;
                    Requested: <strong>{stockInfo.requested}</strong> units
                  </div>
                )}
              </div>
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
                {sel && (
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)',
                    display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <span>Size: <strong style={{ color: 'var(--text)' }}>{sel.size}</strong></span>
                    <span>Colour: <strong style={{ color: 'var(--text)' }}>{sel.colour}</strong></span>
                    <span>Available: <strong style={{
                      color: sel.current_stock === 0 ? '#ef4444'
                        : sel.current_stock <= sel.low_stock_threshold ? '#f59e0b' : '#10b981'
                    }}>{sel.current_stock}</strong></span>
                    {sel.current_stock === 0 && (
                      <span className="badge badge-danger" style={{ fontSize: 10 }}>Out of Stock</span>
                    )}
                    {sel.current_stock > 0 && sel.current_stock <= sel.low_stock_threshold && (
                      <span className="badge badge-warning" style={{ fontSize: 10 }}>
                        <AlertTriangle size={9} /> Low Stock
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Quantity to Issue <span className="required">*</span></label>
                <input type="number" required min="1"
                  value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                  placeholder="Enter quantity"
                />
                {afterStock !== null && (
                  <div style={{ marginTop: 6, fontSize: 12, fontWeight: 600,
                    color: afterStock < 0 ? '#ef4444' : '#64748b' }}>
                    {afterStock < 0
                      ? `⚠ Exceeds stock by ${Math.abs(afterStock)} units`
                      : `After issue: ${afterStock} units remaining`}
                  </div>
                )}
              </div>
            </div>

            {/* ── Row 2: Reference | Remarks ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
              <div className="form-group">
                <label className="form-label">Reference / Order No.</label>
                <input value={form.reference}
                  onChange={e => setForm(f => ({ ...f, reference: e.target.value }))}
                  placeholder="e.g. SO-2025-001"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <input value={form.remarks}
                  onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                  placeholder="e.g. Customer sale"
                />
              </div>
            </div>

            {/* ── Divider + Buttons ── */}
            <div style={{ borderTop: '1px solid var(--border)', margin: '8px 0 20px' }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-outline"
                onClick={() => { setForm(EMPTY); setSuccess(''); setError(''); setStockInfo(null); }}>
                Clear
              </button>
              <button type="submit" className="btn btn-danger" disabled={submitting}
                style={{ minWidth: 170, justifyContent: 'center' }}>
                <PackageMinus size={15} />
                {submitting ? 'Saving…' : 'Save Stock Entry'}
              </button>
            </div>

          </form>
        </div>
      </div>

    </div>
  );
}
