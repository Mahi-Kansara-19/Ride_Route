import { useState, useEffect } from 'react';
import {
  fetchAdminBookings,
  fetchAdminBookingDetails,
  cancelAdminBooking,
} from '../../api/admin';
import { PaginationBar, StatusBadge } from './AdminCharts';

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  const [detailBooking, setDetailBooking] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadBookings = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminBookings({
        search,
        date: dateFilter,
        route: routeFilter,
        status: statusFilter,
        paymentStatus: paymentStatusFilter,
        sortOrder,
        page: targetPage,
        limit: 15,
      });
      setBookings(res.items || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setPages(res.pages || 1);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings(1);
  }, [statusFilter, paymentStatusFilter, sortOrder, dateFilter]);

  const openDetails = async (id) => {
    setDetailLoading(true);
    try {
      const res = await fetchAdminBookingDetails(id);
      setDetailBooking(res.booking);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not load booking details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCancel = async (b) => {
    if (!window.confirm(`Cancel booking #${b._id} and release seats ${b.seats?.join(', ')}?`)) return;
    setError('');
    setFeedback('');
    try {
      await cancelAdminBooking(b._id);
      setFeedback(`Booking #${b._id} cancelled and seats restored.`);
      if (detailBooking?._id === b._id) setDetailBooking(null);
      await loadBookings(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not cancel booking.');
    }
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Manage Bookings</h1>
          <p style={{ fontSize: '13.5px' }}>
            Monitor all reservations, passenger manifests, and Razorpay payment statuses
          </p>
        </div>
      </div>

      {feedback && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13.5px', fontWeight: 600 }}>
          ✓ {feedback}
        </div>
      )}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13.5px', fontWeight: 600 }}>
          ✕ {error}
        </div>
      )}

      <div className="rr-admin-panel-card" style={{ marginBottom: '18px', padding: '16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadBookings(1);
          }}
          className="rr-admin-filters"
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search booking ID, passenger, or payment ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: '210px', flex: 1 }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Route (e.g. Ahmedabad)"
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
            style={{ width: '165px' }}
          />
          <input
            type="date"
            className="form-input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{ width: '150px' }}
          />
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: '145px' }}>
            <option value="">All Status</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select className="form-select" value={paymentStatusFilter} onChange={(e) => setPaymentStatusFilter(e.target.value)} style={{ width: '150px' }}>
            <option value="">All Payments</option>
            <option value="successful">Successful</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <select className="form-select" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} style={{ width: '135px' }}>
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
          <button type="submit" className="btn btn-navy btn-sm">
            Search
          </button>
        </form>
      </div>

      <div className="rr-admin-table-wrap">
        <table className="rr-admin-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Passenger</th>
              <th>Route & Bus</th>
              <th>Seats</th>
              <th>Amount</th>
              <th>Booking Status</th>
              <th>Payment</th>
              <th>Booked On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '36px' }}>
                  Loading bookings...
                </td>
              </tr>
            ) : bookings.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)' }}>
                  No bookings match the selected filters.
                </td>
              </tr>
            ) : (
              bookings.map((b) => (
                <tr key={b._id}>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 700 }}>
                    #{String(b._id).slice(-8)}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {b.user?.name || b.passengers?.[0]?.name || 'Passenger'}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {b.user?.email || '—'}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {b.bus ? `${b.bus.source} → ${b.bus.destination}` : 'N/A'}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {b.bus?.busNumber || '—'}
                    </div>
                  </td>
                  <td>{(b.seats || []).join(', ')}</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>₹{b.totalFare}</td>
                  <td><StatusBadge status={b.status} /></td>
                  <td><StatusBadge status={b.effectivePaymentStatus} /></td>
                  <td style={{ fontSize: '12px' }}>
                    {new Date(b.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openDetails(b._id)}>
                        View
                      </button>
                      {b.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--danger)', borderColor: '#FECACA' }}
                          onClick={() => handleCancel(b)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar page={page} pages={pages} total={total} onPageChange={(p) => loadBookings(p)} />

      {/* Booking Details Modal */}
      {(detailBooking || detailLoading) && (
        <div className="rr-admin-modal-backdrop" onClick={() => setDetailBooking(null)}>
          <div className="rr-admin-modal" onClick={(e) => e.stopPropagation()}>
            {detailLoading ? (
              <p>Loading booking details...</p>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '20px' }}>Booking #{detailBooking._id}</h3>
                  <StatusBadge status={detailBooking.status} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13px' }}>
                  <div><strong>Account Holder:</strong> {detailBooking.user?.name || 'N/A'}</div>
                  <div><strong>Email:</strong> {detailBooking.user?.email || 'N/A'}</div>
                  <div><strong>Route:</strong> {detailBooking.bus ? `${detailBooking.bus.source} → ${detailBooking.bus.destination}` : 'N/A'}</div>
                  <div><strong>Bus:</strong> {detailBooking.bus?.busNumber || 'N/A'}</div>
                  <div><strong>Seats:</strong> {(detailBooking.seats || []).join(', ')}</div>
                  <div><strong>Total Fare:</strong> ₹{detailBooking.totalFare}</div>
                  <div><strong>Payment Status:</strong> <StatusBadge status={detailBooking.effectivePaymentStatus} /></div>
                  <div><strong>Payment Method:</strong> {detailBooking.paymentMethod || 'N/A'}</div>
                  <div><strong>Razorpay Order ID:</strong> {detailBooking.razorpayOrderId || '—'}</div>
                  <div><strong>Razorpay Payment ID:</strong> {detailBooking.razorpayPaymentId || '—'}</div>
                  <div><strong>Booked At:</strong> {new Date(detailBooking.createdAt).toLocaleString('en-IN')}</div>
                  <div>
                    <strong>Payment Timestamp:</strong>{' '}
                    {detailBooking.paymentTimestamp ? new Date(detailBooking.paymentTimestamp).toLocaleString('en-IN') : '—'}
                  </div>
                </div>

                <h4 style={{ fontSize: '14px', marginBottom: '8px' }}>Passenger Manifest</h4>
                <div className="rr-admin-table-wrap" style={{ marginBottom: '18px' }}>
                  <table className="rr-admin-table">
                    <thead>
                      <tr>
                        <th>Seat</th>
                        <th>Name</th>
                        <th>Age</th>
                        <th>Gender</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(detailBooking.passengers || []).map((p, idx) => (
                        <tr key={idx}>
                          <td>#{detailBooking.seats?.[idx] ?? idx + 1}</td>
                          <td style={{ fontWeight: 600 }}>{p.name}</td>
                          <td>{p.age}</td>
                          <td>{p.gender}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Note: Payment statuses are controlled strictly by Razorpay verification & webhooks.
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {detailBooking.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: 'var(--danger)', borderColor: '#FECACA' }}
                        onClick={() => handleCancel(detailBooking)}
                      >
                        Cancel Booking
                      </button>
                    )}
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetailBooking(null)}>
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
