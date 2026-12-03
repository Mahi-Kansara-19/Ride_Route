import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchAdminBusDetails } from '../../api/admin';
import { StatusBadge } from './AdminCharts';

export default function AdminBusDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchAdminBusDetails(id)
      .then((res) => setData(res))
      .catch((err) => setError(err?.response?.data?.error || 'Failed to load bus details.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="rr-admin-panel-card">Loading bus details...</div>;
  }
  if (error || !data?.bus) {
    return (
      <div className="rr-admin-panel-card">
        <p style={{ color: 'var(--danger)' }}>{error || 'Bus not found'}</p>
        <Link to="/admin/buses" className="btn btn-outline btn-sm" style={{ marginTop: '12px' }}>
          ← Back to Buses
        </Link>
      </div>
    );
  }

  const { bus, bookings = [] } = data;
  const totalSeats = bus.totalSeats || 28;
  const freeSet = new Set(bus.availableSeats || []);

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <Link to="/admin/buses" style={{ fontSize: '13px', color: 'var(--secondary)', fontWeight: 700 }}>
            ← Back to Manage Buses
          </Link>
          <h1 style={{ fontSize: '24px', marginTop: '4px' }}>
            {bus.busNumber} — {bus.busName}
          </h1>
        </div>
        <StatusBadge status={bus.isActive ? 'active' : 'inactive'} />
      </div>

      <div className="rr-admin-kpi-grid">
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>ROUTE</div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)' }}>
              {bus.source} → {bus.destination}
            </div>
          </div>
        </div>
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>SEAT OCCUPANCY</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--secondary)' }}>
              {bus.bookedCount} / {totalSeats} ({bus.occupancyPercent}%)
            </div>
          </div>
        </div>
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>BASE FARE</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent)' }}>₹{bus.fare}</div>
          </div>
        </div>
        <div className="rr-admin-kpi-card">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>ASSIGNED DRIVER</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--primary)' }}>
              {bus.assignedDriver?.fullName || 'Not Assigned'}
            </div>
          </div>
        </div>
      </div>

      <div className="rr-admin-charts-grid">
        <div className="rr-admin-panel-card">
          <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>Bus Specifications & Amenities</h3>
          {bus.imageUrl && (
            <img
              src={bus.imageUrl}
              alt={bus.busName}
              style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', borderRadius: '10px', marginBottom: '12px' }}
            />
          )}
          <div style={{ display: 'grid', gap: '8px', fontSize: '13.5px' }}>
            <div><strong>Type:</strong> {bus.busType}</div>
            <div><strong>Operator:</strong> {bus.operator}</div>
            <div><strong>Departure:</strong> {new Date(bus.departureTime).toLocaleString('en-IN')}</div>
            <div><strong>Arrival:</strong> {new Date(bus.arrivalTime).toLocaleString('en-IN')}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
              {(bus.amenities || []).map((a) => (
                <span key={a} className="badge badge-primary" style={{ fontSize: '11px' }}>
                  {a}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rr-admin-panel-card">
          <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>Live Seat Map Overview</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '8px' }}>
            {Array.from({ length: totalSeats }, (_, i) => i + 1).map((seat) => {
              const isFree = freeSet.has(seat);
              return (
                <div
                  key={seat}
                  style={{
                    padding: '8px 0',
                    textAlign: 'center',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    background: isFree ? '#ECFDF5' : '#FEE2E2',
                    color: isFree ? '#065F46' : '#991B1B',
                    border: `1px solid ${isFree ? '#A7F3D0' : '#FECACA'}`,
                  }}
                >
                  #{seat}
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '10px' }}>
            Green = Available • Red = Reserved / Booked
          </div>
        </div>
      </div>

      <div className="rr-admin-panel-card">
        <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>Recent Bookings on This Bus</h3>
        <div className="rr-admin-table-wrap">
          <table className="rr-admin-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Passenger</th>
                <th>Seats</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>
                    No bookings recorded for this bus yet.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{b._id}</td>
                    <td>{b.user?.name || b.passengers?.[0]?.name || 'Passenger'}</td>
                    <td>{(b.seats || []).join(', ')}</td>
                    <td style={{ fontWeight: 700 }}>₹{b.totalFare}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td>{new Date(b.createdAt).toLocaleString('en-IN')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
