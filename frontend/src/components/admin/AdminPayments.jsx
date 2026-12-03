import { useState, useEffect } from 'react';
import { fetchAdminPayments, fetchAdminPaymentDetails } from '../../api/admin';
import { PaginationBar, StatusBadge } from './AdminCharts';

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadPayments = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminPayments({
        search,
        status: statusFilter,
        startDate,
        endDate,
        page: targetPage,
        limit: 15,
      });
      setPayments(res.items || []);
      setSummary(res.summary || {});
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setPages(res.pages || 1);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load payment records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments(1);
  }, [statusFilter, startDate, endDate]);

  const openDetails = async (bookingId) => {
    setDetailLoading(true);
    try {
      const res = await fetchAdminPaymentDetails(bookingId);
      setDetail(res.payment);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load payment details.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Manage Payments — Razorpay</h1>
          <p style={{ fontSize: '13.5px' }}>
            Verified Razorpay transaction ledger (read-only; statuses update strictly via signature verification & webhooks)
          </p>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="rr-admin-kpi-grid">
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>VERIFIED REVENUE</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--success)', marginTop: '4px' }}>
              ₹{Number(summary.totalRevenue || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <span style={{ fontSize: '22px' }}>💰</span>
        </div>
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>SUCCESSFUL</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary)', marginTop: '4px' }}>
              {summary.successfulCount || 0}
            </div>
          </div>
          <span style={{ fontSize: '22px' }}>✅</span>
        </div>
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>PENDING</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#B45309', marginTop: '4px' }}>
              {summary.pendingCount || 0}
            </div>
          </div>
          <span style={{ fontSize: '22px' }}>⏳</span>
        </div>
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>FAILED</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--danger)', marginTop: '4px' }}>
              {summary.failedCount || 0}
            </div>
          </div>
          <span style={{ fontSize: '22px' }}>✕</span>
        </div>
      </div>

      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13.5px', fontWeight: 600 }}>
          ✕ {error}
        </div>
      )}

      <div className="rr-admin-panel-card" style={{ marginBottom: '18px', padding: '16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadPayments(1);
          }}
          className="rr-admin-filters"
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search Payment ID, Order ID, Booking ID, or passenger..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: '230px', flex: 1 }}
          />
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: '150px' }}>
            <option value="">All Statuses</option>
            <option value="successful">Successful</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ width: '145px' }} />
          <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ width: '145px' }} />
          <button type="submit" className="btn btn-navy btn-sm">
            Search
          </button>
        </form>
      </div>

      <div className="rr-admin-table-wrap">
        <table className="rr-admin-table">
          <thead>
            <tr>
              <th>Razorpay Payment ID</th>
              <th>Razorpay Order ID</th>
              <th>Booking ID</th>
              <th>Passenger</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '36px' }}>
                  Loading payment transactions...
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)' }}>
                  No payment transactions found.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.bookingId}>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                    {p.razorpayPaymentId || '—'}
                  </td>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                    {p.razorpayOrderId || '—'}
                  </td>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                    #{String(p.bookingId).slice(-8)}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{p.passenger?.name || 'Passenger'}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{p.passenger?.email || '—'}</div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    ₹{p.amount} {p.currency}
                  </td>
                  <td style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 600 }}>
                    {p.paymentMethod || '—'}
                  </td>
                  <td style={{ fontSize: '12px' }}>
                    {new Date(p.paymentDate).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td><StatusBadge status={p.paymentStatus} /></td>
                  <td>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openDetails(p.bookingId)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar page={page} pages={pages} total={total} onPageChange={(p) => loadPayments(p)} />

      {(detail || detailLoading) && (
        <div className="rr-admin-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="rr-admin-modal" onClick={(e) => e.stopPropagation()}>
            {detailLoading ? (
              <p>Loading transaction details...</p>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '20px' }}>Payment Transaction Details</h3>
                  <StatusBadge status={detail.paymentStatus} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '16px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' }}>
                  <div><strong>Booking ID:</strong> {detail.bookingId}</div>
                  <div><strong>Booking Status:</strong> <StatusBadge status={detail.bookingStatus} /></div>
                  <div><strong>Razorpay Payment ID:</strong> {detail.razorpayPaymentId || '—'}</div>
                  <div><strong>Razorpay Order ID:</strong> {detail.razorpayOrderId || '—'}</div>
                  <div><strong>Amount:</strong> ₹{detail.amount} ({detail.currency})</div>
                  <div><strong>Method:</strong> {detail.paymentMethod || 'N/A'}</div>
                  <div><strong>Passenger:</strong> {detail.passenger?.name || 'N/A'}</div>
                  <div><strong>Email:</strong> {detail.passenger?.email || 'N/A'}</div>
                  <div><strong>Route:</strong> {detail.bus ? `${detail.bus.source} → ${detail.bus.destination}` : 'N/A'}</div>
                  <div><strong>Timestamp:</strong> {new Date(detail.paymentDate).toLocaleString('en-IN')}</div>
                </div>

                {detail.paymentFailureReason && (
                  <div style={{ background: '#FEF2F2', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px' }}>
                    <strong>Failure Reason:</strong> {detail.paymentFailureReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetail(null)}>
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
