import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchAdminOverview } from '../../api/admin';
import {
  BarChartCard,
  AreaLineChartCard,
  DonutChartCard,
  HorizontalBarList,
  StatusBadge,
} from './AdminCharts';

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminOverview();
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="rr-admin-panel-card" style={{ textAlign: 'center', padding: '56px' }}>
        <h3 style={{ color: 'var(--primary)' }}>Loading live system metrics...</h3>
        <p style={{ fontSize: '13px', marginTop: '6px' }}>Aggregating buses, routes, bookings, and Razorpay payments</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rr-admin-panel-card" style={{ borderColor: '#FECACA', background: '#FEF2F2' }}>
        <strong style={{ color: '#B91C1C' }}>{error}</strong>
        <div style={{ marginTop: '12px' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadOverview}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const recent = data?.recentActivity || {};

  const kpiCards = [
    { label: 'Total Buses', value: stats.totalBuses || 0, icon: '🚌', color: '#2864D8', link: '/admin/buses' },
    { label: 'Active Buses', value: stats.activeBuses || 0, icon: '✅', color: '#16A36A', link: '/admin/buses' },
    { label: 'Total Routes', value: stats.totalRoutes || 0, icon: '🗺️', color: '#0EA5E9', link: '/admin/routes' },
    { label: 'Total Drivers', value: stats.totalDrivers || 0, icon: '🪪', color: '#8B5CF6', link: '/admin/drivers' },
    { label: 'Total Passengers', value: stats.totalPassengers || 0, icon: '👥', color: '#2563EB', link: '/admin/passengers' },
    { label: 'Total Bookings', value: stats.totalBookings || 0, icon: '🎫', color: '#142B4A', link: '/admin/bookings' },
    { label: 'Confirmed Bookings', value: stats.confirmedBookings || 0, icon: '🛡️', color: '#16A36A', link: '/admin/bookings' },
    { label: 'Cancelled Bookings', value: stats.cancelledBookings || 0, icon: '✖️', color: '#EF4444', link: '/admin/bookings' },
    {
      label: 'Total Revenue',
      value: `₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN')}`,
      icon: '💳',
      color: '#FF8A3D',
      link: '/admin/payments',
    },
  ];

  return (
    <div>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Operations Overview</h1>
          <p style={{ fontSize: '13.5px' }}>Real-time bus fleet, reservations, and verified Razorpay revenue</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadOverview}>
          ↻ Refresh Data
        </button>
      </div>

      {/* 9 Statistics Cards */}
      <div className="rr-admin-kpi-grid">
        {kpiCards.map((card) => (
          <Link key={card.label} to={card.link} className="rr-admin-kpi-card" style={{ textDecoration: 'none' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--primary)', marginTop: '6px' }}>
                {card.value}
              </div>
            </div>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: `${card.color}18`,
                color: card.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                flexShrink: 0,
              }}
            >
              {card.icon}
            </div>
          </Link>
        ))}
      </div>

      {/* Interactive Charts */}
      <div className="rr-admin-charts-grid">
        <BarChartCard
          title="Monthly Booking Statistics"
          subtitle="Bookings created over the last 6 months"
          data={charts.monthlyStats || []}
          labelKey="month"
          valueKey="bookings"
          color="#2864D8"
        />

        <AreaLineChartCard
          title="Monthly Revenue Analytics"
          subtitle="Verified paid revenue (INR) over the last 6 months"
          data={charts.monthlyStats || []}
          labelKey="month"
          valueKey="revenue"
          color="#16A36A"
          valuePrefix="₹"
        />

        <DonutChartCard
          title="Booking Status Distribution"
          subtitle="Confirmed, pending, failed, and cancelled bookings"
          segments={charts.statusDistribution || []}
        />

        <HorizontalBarList
          title="Popular Routes"
          subtitle="Top routes ranked by reservation volume"
          items={charts.popularRoutes || []}
          labelKey="route"
          valueKey="bookings"
          suffix=" bookings"
          barColor="#2864D8"
          subLabelRender={(item) => `Verified Revenue: ₹${Number(item.revenue || 0).toLocaleString('en-IN')}`}
        />
      </div>

      {/* Bus Occupancy Statistics */}
      <div style={{ marginBottom: '24px' }}>
        <HorizontalBarList
          title="Bus Occupancy Statistics"
          subtitle="Seat utilization across active schedules"
          items={charts.busOccupancy || []}
          labelKey="busNumber"
          valueKey="occupancyPercent"
          maxValue={100}
          suffix="%"
          barColor="#FF8A3D"
          subLabelRender={(item) =>
            `${item.route} • ${item.bookedSeats}/${item.totalSeats} seats occupied`
          }
        />
      </div>

      {/* Recent Activity Grid */}
      <div className="rr-admin-charts-grid">
        {/* Recent Bookings */}
        <div className="rr-admin-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '16px' }}>Recent Bookings</h3>
            <Link to="/admin/bookings" style={{ fontSize: '12px', color: 'var(--secondary)', fontWeight: 700 }}>
              View All →
            </Link>
          </div>
          {(recent.recentBookings || []).length === 0 ? (
            <p style={{ fontSize: '13px' }}>No bookings yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recent.recentBookings.map((b) => (
                <div
                  key={b._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    background: '#F8FAFC',
                    borderRadius: '10px',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>
                      {b.passengerName} • {b.route}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      Seats: {(b.seats || []).join(', ')} • ₹{b.totalFare}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="rr-admin-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '16px' }}>Recent Payments</h3>
            <Link to="/admin/payments" style={{ fontSize: '12px', color: 'var(--secondary)', fontWeight: 700 }}>
              View All →
            </Link>
          </div>
          {(recent.recentPayments || []).length === 0 ? (
            <p style={{ fontSize: '13px' }}>No payment transactions recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recent.recentPayments.map((p) => (
                <div
                  key={p.bookingId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    background: '#F8FAFC',
                    borderRadius: '10px',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>
                      {p.passengerName} • ₹{p.amount}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                      {p.razorpayPaymentId || p.razorpayOrderId || `Booking #${String(p.bookingId).slice(-6)}`}
                    </div>
                  </div>
                  <StatusBadge status={p.paymentStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Registered Passengers */}
        <div className="rr-admin-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '16px' }}>Recently Registered Passengers</h3>
            <Link to="/admin/passengers" style={{ fontSize: '12px', color: 'var(--secondary)', fontWeight: 700 }}>
              View All →
            </Link>
          </div>
          {(recent.recentPassengers || []).length === 0 ? (
            <p style={{ fontSize: '13px' }}>No registered passengers yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recent.recentPassengers.map((u) => (
                <div
                  key={u._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    background: '#F8FAFC',
                    borderRadius: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>{u.name}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{u.email}</div>
                  </div>
                  <StatusBadge status={u.isActive ? 'active' : 'inactive'} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Added Buses */}
        <div className="rr-admin-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '16px' }}>Recently Added Buses</h3>
            <Link to="/admin/buses" style={{ fontSize: '12px', color: 'var(--secondary)', fontWeight: 700 }}>
              Manage Fleet →
            </Link>
          </div>
          {(recent.recentBuses || []).length === 0 ? (
            <p style={{ fontSize: '13px' }}>No buses registered yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recent.recentBuses.map((bus) => (
                <div
                  key={bus._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    background: '#F8FAFC',
                    borderRadius: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>
                      {bus.busNumber} • {bus.busName}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {bus.route} • ₹{bus.fare}
                    </div>
                  </div>
                  <StatusBadge status={bus.isActive ? 'active' : 'inactive'} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
