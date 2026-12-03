import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listBookings, cancelBooking, getProfile } from '../../api';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [retryingId, setRetryingId] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState({ type: '', text: '' });

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch authenticated user profile
      const profile = await getProfile();
      setUser(profile);

      // 2. Fetch bookings
      try {
        const apiBookings = await listBookings();
        if (Array.isArray(apiBookings)) {
          setBookings(apiBookings);
        } else {
          loadLocalBookings(profile);
        }
      } catch (err) {
        loadLocalBookings(profile);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadLocalBookings = (currUser) => {
    const local = localStorage.getItem('my_bookings');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        setBookings(parsed);
      } catch (e) {
        setBookings([]);
      }
    } else {
      // New user starts with clean empty list so no other person's account is displayed!
      setBookings([]);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleCancel = async (bookingId) => {
    const confirm = window.confirm('Are you sure you want to cancel this booking? A 100% simulated refund will be credited.');
    if (!confirm) return;

    try {
      await cancelBooking(bookingId);
    } catch (e) {
      console.log('Local fallback cancellation');
    }

    const updated = bookings.map((b) =>
      b.bookingId === bookingId || b._id === bookingId ? { ...b, status: 'CANCELLED' } : b
    );
    setBookings(updated);
    localStorage.setItem('my_bookings', JSON.stringify(updated));
  };

  const handleRetryPayment = async (booking) => {
    const id = booking._id || booking.bookingId;
    if (!id) return;
    setRetryingId(id);
    setPaymentMessage({ type: '', text: '' });

    await openRazorpayCheckout({
      bookingId: id,
      bus: booking.bus,
      prefill: {
        name: booking.passengers?.[0]?.name || user?.name || '',
        email: user?.email || '',
      },
      onVerifying: () => {
        setPaymentMessage({ type: 'info', text: 'Verifying payment with server...' });
      },
      onSuccess: async (verificationResult) => {
        setRetryingId(null);
        setPaymentMessage({
          type: 'success',
          text: `Payment verified (${verificationResult.paymentId}). Booking #${id} is now confirmed!`,
        });
        await fetchDashboardData();
      },
      onFailure: async (message) => {
        setRetryingId(null);
        setPaymentMessage({
          type: 'error',
          text: message || 'Payment failed. You can retry payment anytime from this booking.',
        });
        await fetchDashboardData();
      },
      onDismiss: () => {
        setRetryingId(null);
        setPaymentMessage({
          type: 'info',
          text: 'Payment window closed. Your booking remains pending until payment is completed.',
        });
      },
    });
  };

  // Filter bookings based on Tab
  const filteredBookings = bookings.filter((b) => {
    const bStatus = (b.status || 'CONFIRMED').toUpperCase();
    const pStatus = (b.paymentStatus || '').toLowerCase();
    if (activeTab === 'UPCOMING') return bStatus === 'CONFIRMED';
    if (activeTab === 'PENDING') return bStatus === 'PENDING' || bStatus === 'FAILED' || pStatus === 'pending' || pStatus === 'failed';
    if (activeTab === 'COMPLETED') return bStatus === 'COMPLETED';
    if (activeTab === 'CANCELLED') return bStatus === 'CANCELLED';
    return true;
  });

  const totalSpent = bookings
    .filter((b) => {
      const bStatus = (b.status || '').toUpperCase();
      if (bStatus === 'CANCELLED' || bStatus === 'PENDING' || bStatus === 'FAILED') return false;
      if (b.paymentStatus) return b.paymentStatus === 'successful';
      return bStatus === 'CONFIRMED' || bStatus === 'COMPLETED';
    })
    .reduce((acc, curr) => acc + (curr.totalFare || 850), 0);

  const userName = user?.name || 'Mahi';

  return (
    <div style={{ backgroundColor: 'var(--background)', minHeight: 'calc(100vh - 74px)', paddingBottom: '80px' }}>
      {/* Personalized Welcome Header Banner */}
      <section className="rr-dashboard-header">
        <div className="rr-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <span className="badge badge-accent" style={{ marginBottom: '8px' }}>
                Passenger Portal
              </span>
              <h1 style={{ color: '#fff', fontSize: '32px' }}>
                Welcome back, {userName}!
              </h1>
              <p style={{ color: '#93C5FD', fontSize: '15px' }}>
                {user?.email || 'Logged In'} • Verified RideRoute Passenger
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <Link to="/profile" className="btn btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
                👤 View Profile
              </Link>
              <Link to="/search" className="btn btn-accent btn-lg">
                + Book New Ticket
              </Link>
            </div>
          </div>

          {/* 4 Quick Stats Cards */}
          <div className="rr-stats-grid">
            <div className="rr-stat-card">
              <div style={{ fontSize: '12px', textTransform: 'uppercase', color: '#93C5FD' }}>Total Bookings</div>
              <div className="rr-stat-val">{bookings.length}</div>
            </div>

            <div className="rr-stat-card">
              <div style={{ fontSize: '12px', textTransform: 'uppercase', color: '#93C5FD' }}>Active Upcoming</div>
              <div className="rr-stat-val">
                {bookings.filter((b) => (b.status || 'CONFIRMED') === 'CONFIRMED').length}
              </div>
            </div>

            <div className="rr-stat-card">
              <div style={{ fontSize: '12px', textTransform: 'uppercase', color: '#93C5FD' }}>Total Amount Paid</div>
              <div className="rr-stat-val">₹{totalSpent}</div>
            </div>

            <div className="rr-stat-card">
              <div style={{ fontSize: '12px', textTransform: 'uppercase', color: '#93C5FD' }}>Reward Miles</div>
              <div className="rr-stat-val">{bookings.length * 50 + 200} pts</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bookings Section */}
      <div className="rr-container">
        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '12px', borderBottom: '2px solid var(--border)', marginBottom: '28px', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `All Trips (${bookings.length})` },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'PENDING', label: 'Pending / Retry' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'CANCELLED', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'none',
                border: 'none',
                padding: '12px 20px',
                fontFamily: 'var(--font-heading)',
                fontSize: '15px',
                fontWeight: 700,
                color: activeTab === tab.id ? 'var(--secondary)' : 'var(--text-secondary)',
                borderBottom: activeTab === tab.id ? '3px solid var(--secondary)' : '3px solid transparent',
                marginBottom: '-2px',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {paymentMessage.text && (
          <div
            style={{
              background:
                paymentMessage.type === 'success'
                  ? '#ECFDF5'
                  : paymentMessage.type === 'error'
                    ? '#FEF2F2'
                    : '#EFF6FF',
              border: `1px solid ${
                paymentMessage.type === 'success'
                  ? '#A7F3D0'
                  : paymentMessage.type === 'error'
                    ? '#FECACA'
                    : '#BFDBFE'
              }`,
              color:
                paymentMessage.type === 'success'
                  ? '#065F46'
                  : paymentMessage.type === 'error'
                    ? '#B91C1C'
                    : '#1D4ED8',
              borderRadius: '10px',
              padding: '12px 16px',
              fontSize: '14px',
              fontWeight: 600,
              marginBottom: '20px',
            }}
          >
            {paymentMessage.text}
          </div>
        )}

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
            <div style={{ fontSize: '36px', marginBottom: '16px' }}>🎫</div>
            <h3 style={{ fontSize: '20px', color: 'var(--primary)', marginBottom: '8px' }}>
              No Bookings Found
            </h3>
            <p style={{ marginBottom: '24px', maxWidth: '420px', margin: '0 auto 24px' }}>
              {userName}, you have no bookings in this view. Ready to plan your journey with guaranteed luxury seating?
            </p>
            <Link to="/search" className="btn btn-primary btn-lg">
              Search Buses & Book Seat
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {filteredBookings.map((b) => {
              const bus = b.bus || {};
              const id = b.bookingId || b._id;
              const status = (b.status || 'CONFIRMED').toUpperCase();
              const paymentStatus = (b.paymentStatus || (status === 'CONFIRMED' ? 'successful' : 'pending')).toLowerCase();
              const isRetryEligible =
                status !== 'CANCELLED' &&
                (status === 'PENDING' || status === 'FAILED' || paymentStatus === 'pending' || paymentStatus === 'failed');
              const depDate = bus.departureTime ? new Date(bus.departureTime) : new Date();

              return (
                <div key={id} className="card" style={{ padding: '24px 28px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <span className="badge badge-primary">
                        Booking #{id}
                      </span>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Txn: {b.razorpayPaymentId || b.transactionId}
                      </span>
                      {b.paymentMethod && (
                        <span className="badge badge-muted" style={{ fontSize: '11px' }}>
                          {String(b.paymentMethod).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {status === 'CONFIRMED' && (
                        <span className="badge badge-success">✓ CONFIRMED</span>
                      )}
                      {status === 'PENDING' && (
                        <span className="badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>
                          ⏳ PAYMENT PENDING
                        </span>
                      )}
                      {status === 'FAILED' && (
                        <span className="badge" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}>
                          ✕ PAYMENT FAILED
                        </span>
                      )}
                      {status === 'COMPLETED' && (
                        <span className="badge badge-muted">COMPLETED</span>
                      )}
                      {status === 'CANCELLED' && (
                        <span className="badge" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}>
                          CANCELLED
                        </span>
                      )}
                    </div>
                  </div>

                  {status === 'FAILED' && b.paymentFailureReason && (
                    <div style={{ fontSize: '12px', color: 'var(--danger)', marginBottom: '12px' }}>
                      Reason: {b.paymentFailureReason}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '24px', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>
                        {bus.source || 'Ahmedabad'} ➔ {bus.destination || 'Mumbai'}
                      </div>
                      <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {bus.operator || 'RideRoute Luxury Express'} • Bus #{bus.busNumber || 'RR-108'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Travel Date</div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--primary)' }}>
                        {depDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B' }}>
                        {depDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Seats & Fare</div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--secondary)' }}>
                        Seat(s): {b.seats ? (Array.isArray(b.seats) ? b.seats.join(', ') : b.seats) : '11'}
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--accent)' }}>
                        ₹{b.totalFare}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      {isRetryEligible && (
                        <button
                          onClick={() => handleRetryPayment(b)}
                          className="btn btn-accent btn-sm"
                          disabled={retryingId === id}
                        >
                          {retryingId === id ? 'Opening...' : 'Retry Payment'}
                        </button>
                      )}

                      <Link to={`/ticket/${id}`} state={{ ticket: b }} className="btn btn-navy btn-sm">
                        View Ticket
                      </Link>

                      {status !== 'CANCELLED' && status !== 'COMPLETED' && (
                        <button
                          onClick={() => handleCancel(id)}
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--danger)', borderColor: '#FCA5A5' }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
