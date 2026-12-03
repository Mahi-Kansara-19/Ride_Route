import { useState, useEffect } from 'react';
import {
  fetchAdminPassengers,
  fetchAdminPassengerDetails,
  toggleAdminPassengerStatus,
} from '../../api/admin';
import { PaginationBar, StatusBadge } from './AdminCharts';

export default function AdminPassengers() {
  const [passengers, setPassengers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadPassengers = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminPassengers({
        search,
        status: statusFilter,
        page: targetPage,
        limit: 15,
      });
      setPassengers(res.items || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setPages(res.pages || 1);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load passengers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPassengers(1);
  }, [statusFilter]);

  const openProfile = async (id) => {
    setProfileLoading(true);
    try {
      const res = await fetchAdminPassengerDetails(id);
      setSelectedProfile(res);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load passenger profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleToggleStatus = async (p) => {
    setError('');
    setFeedback('');
    try {
      await toggleAdminPassengerStatus(p._id, !(p.isActive !== false));
      setFeedback(`Passenger ${p.name} account ${p.isActive !== false ? 'deactivated' : 'activated'}.`);
      await loadPassengers(page);
      if (selectedProfile?.passenger?._id === p._id) {
        await openProfile(p._id);
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to update passenger account status.');
    }
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Manage Passengers</h1>
          <p style={{ fontSize: '13.5px' }}>View registered passenger profiles, booking counts, and account status</p>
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
            loadPassengers(1);
          }}
          className="rr-admin-filters"
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search passengers by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: '220px', flex: 1 }}
          />
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: '150px' }}>
            <option value="">All Accounts</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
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
              <th>Passenger Name</th>
              <th>Email & Phone</th>
              <th>Total Bookings</th>
              <th>Total Paid</th>
              <th>Registered On</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px' }}>
                  Loading passengers...
                </td>
              </tr>
            ) : passengers.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)' }}>
                  No passengers found.
                </td>
              </tr>
            ) : (
              passengers.map((p) => (
                <tr key={p._id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{p.name}</td>
                  <td>
                    <div>{p.email}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{p.phone || 'No phone on file'}</div>
                  </td>
                  <td style={{ fontWeight: 700 }}>{p.totalBookings || 0}</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>₹{p.totalSpent || 0}</td>
                  <td style={{ fontSize: '12.5px' }}>
                    {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td><StatusBadge status={p.isActive ? 'active' : 'inactive'} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openProfile(p._id)}>
                        Profile & History
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleStatus(p)}>
                        {p.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar page={page} pages={pages} total={total} onPageChange={(p) => loadPassengers(p)} />

      {(selectedProfile || profileLoading) && (
        <div className="rr-admin-modal-backdrop" onClick={() => setSelectedProfile(null)}>
          <div className="rr-admin-modal" onClick={(e) => e.stopPropagation()}>
            {profileLoading ? (
              <p>Loading passenger profile...</p>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <h3 style={{ fontSize: '20px' }}>{selectedProfile.passenger.name}</h3>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {selectedProfile.passenger.email} • Joined{' '}
                      {new Date(selectedProfile.passenger.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <StatusBadge status={selectedProfile.passenger.isActive ? 'active' : 'inactive'} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>TOTAL BOOKINGS</div>
                    <div style={{ fontSize: '18px', fontWeight: 800 }}>{selectedProfile.passenger.totalBookings}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>TOTAL PAID</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent)' }}>
                      ₹{selectedProfile.passenger.totalSpent}
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>PHONE</div>
                    <div style={{ fontSize: '14px', fontWeight: 700 }}>
                      {selectedProfile.passenger.phone || 'Not provided'}
                    </div>
                  </div>
                </div>

                <h4 style={{ fontSize: '14px', marginBottom: '8px' }}>Booking History</h4>
                <div className="rr-admin-table-wrap" style={{ marginBottom: '16px' }}>
                  <table className="rr-admin-table">
                    <thead>
                      <tr>
                        <th>Route</th>
                        <th>Seats</th>
                        <th>Fare</th>
                        <th>Status</th>
                        <th>Payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedProfile.bookings || []).length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>
                            No bookings yet.
                          </td>
                        </tr>
                      ) : (
                        selectedProfile.bookings.map((b) => (
                          <tr key={b._id}>
                            <td>{b.bus ? `${b.bus.source} → ${b.bus.destination}` : 'N/A'}</td>
                            <td>{(b.seats || []).join(', ')}</td>
                            <td>₹{b.totalFare}</td>
                            <td><StatusBadge status={b.status} /></td>
                            <td><StatusBadge status={b.effectivePaymentStatus} /></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelectedProfile(null)}>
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
