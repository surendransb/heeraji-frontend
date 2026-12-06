import { useEffect, useState } from 'react';
import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/axios';

const PAGE_SIZE = 20;

function fmtDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

export default function Movements() {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filters, setFilters]     = useState({ variant_id: '', movement_type: '', from_date: '', to_date: '' });
  const [page, setPage]           = useState(1);

  function load(f = filters) {
    const params = {};
    if (f.variant_id)    params.variant_id    = f.variant_id;
    if (f.movement_type) params.movement_type = f.movement_type;
    if (f.from_date)     params.from_date     = f.from_date;
    if (f.to_date)       params.to_date       = f.to_date;
    setLoading(true);
    api.get('stock/movements/', { params })
      .then(r => { setMovements(r.data); setPage(1); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  const totalPages = Math.max(1, Math.ceil(movements.length / PAGE_SIZE));
  const paged = movements.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="page-wrap">
      <div className="page-header">
        <div>
          <h1 className="page-title">Stock Movements</h1>
          <p className="page-subtitle">Complete history of stock in and out transactions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ padding: '14px 20px' }}>
          <div className="filter-bar">
            <input type="text" placeholder="Variant ID…" value={filters.variant_id}
              onChange={e => setFilters(f => ({ ...f, variant_id: e.target.value }))}
              style={{ maxWidth: 110 }} />
            <select value={filters.movement_type}
              onChange={e => setFilters(f => ({ ...f, movement_type: e.target.value }))}
              style={{ maxWidth: 130 }}>
              <option value="">All Types</option>
              <option value="IN">Stock In</option>
              <option value="OUT">Stock Out</option>
            </select>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>From</label>
              <input type="date" value={filters.from_date}
                onChange={e => setFilters(f => ({ ...f, from_date: e.target.value }))}
                style={{ maxWidth: 150 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>To</label>
              <input type="date" value={filters.to_date}
                onChange={e => setFilters(f => ({ ...f, to_date: e.target.value }))}
                style={{ maxWidth: 150 }} />
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => load(filters)}>Apply Filters</button>
            <button className="btn btn-outline btn-sm" onClick={() => {
              const r = { variant_id: '', movement_type: '', from_date: '', to_date: '' };
              setFilters(r); load(r);
            }}>Clear</button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Variant ID</th>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Reference</th>
                    <th>Remarks</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr><td colSpan={7}>
                      <div className="empty-state">
                        <ArrowLeftRight size={36} />
                        <span>No movements found</span>
                      </div>
                    </td></tr>
                  ) : paged.map((m, i) => (
                    <tr key={m.id}>
                      <td style={{ color: '#94a3b8', fontSize: 12 }}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                      <td className="sku-cell">#{m.variant}</td>
                      <td>
                        <span className={`badge ${m.movement_type === 'IN' ? 'badge-success' : 'badge-danger'}`}>
                          {m.movement_type === 'IN' ? '▲ IN' : '▼ OUT'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, fontSize: 15 }}>{m.quantity}</td>
                      <td style={{ color: '#64748b' }}>{m.reference || '—'}</td>
                      <td style={{ color: '#94a3b8', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.remarks || '—'}
                      </td>
                      <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{fmtDate(m.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0' }}>
              <div className="pagination">
                <span>Showing {Math.min((page - 1) * PAGE_SIZE + 1, movements.length)}–{Math.min(page * PAGE_SIZE, movements.length)} of {movements.length}</span>
                <div className="pagination-controls">
                  <button className="btn btn-outline btn-sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <span style={{ fontSize: 12 }}>Page {page} / {totalPages}</span>
                  <button className="btn btn-outline btn-sm" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
