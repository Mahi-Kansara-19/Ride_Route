import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchAdminBuses,
  createAdminBus,
  updateAdminBus,
  toggleAdminBusStatus,
  deleteAdminBus,
} from '../../api/admin';
import { PaginationBar, StatusBadge } from './AdminCharts';

const EMPTY_FORM = {
  busNumber: '',
  busName: '',
  operator: 'RideRoute Express',
  busType: 'AC Sleeper',
  source: '',
  destination: '',
  departureTime: '',
  arrivalTime: '',
  totalSeats: 28,
  fare: 850,
  amenities: 'AC, WiFi, Charging Point, GPS Tracking',
  imageUrl: '',
  isActive: true,
};

function toDateTimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function AdminBuses() {
  const [buses, setBuses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [busTypeFilter, setBusTypeFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadBuses = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminBuses({
        search,
        busType: busTypeFilter,
        availability: availabilityFilter,
        status: statusFilter,
        page: targetPage,
        limit: 12,
      });
      setBuses(res.items || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setPages(res.pages || 1);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load buses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuses(1);
  }, [busTypeFilter, availabilityFilter, statusFilter]);

  const openCreateModal = () => {
    const dep = new Date(Date.now() + 24 * 60 * 60 * 1000);
    dep.setHours(21, 0, 0, 0);
    const arr = new Date(dep.getTime() + 8 * 60 * 60 * 1000);
    setEditingBus(null);
    setForm({
      ...EMPTY_FORM,
      departureTime: toDateTimeLocal(dep),
      arrivalTime: toDateTimeLocal(arr),
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (bus) => {
    setEditingBus(bus);
    setForm({
      busNumber: bus.busNumber || '',
      busName: bus.busName || bus.operator || '',
      operator: bus.operator || '',
      busType: bus.busType || 'AC Sleeper',
      source: bus.source || '',
      destination: bus.destination || '',
      departureTime: toDateTimeLocal(bus.departureTime),
      arrivalTime: toDateTimeLocal(bus.arrivalTime),
      totalSeats: bus.totalSeats || 28,
      fare: bus.fare || 850,
      amenities: Array.isArray(bus.amenities) ? bus.amenities.join(', ') : '',
      imageUrl: bus.imageUrl || '',
      isActive: bus.isActive !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        totalSeats: Number(form.totalSeats),
        fare: Number(form.fare),
        departureTime: new Date(form.departureTime).toISOString(),
        arrivalTime: new Date(form.arrivalTime).toISOString(),
      };
      if (editingBus) {
        await updateAdminBus(editingBus._id, payload);
        setFeedback(`Bus ${form.busNumber} updated successfully.`);
      } else {
        await createAdminBus(payload);
        setFeedback(`Bus ${form.busNumber} added to fleet.`);
      }
      setModalOpen(false);
      await loadBuses(page);
    } catch (err) {
      setFormError(err?.response?.data?.error || 'Could not save bus details.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (bus) => {
    setFeedback('');
    setError('');
    try {
      await toggleAdminBusStatus(bus._id, !(bus.isActive !== false));
      setFeedback(`Bus ${bus.busNumber} is now ${bus.isActive !== false ? 'inactive' : 'active'}.`);
      await loadBuses(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to update bus status.');
    }
  };

  const handleDelete = async (bus) => {
    if (!window.confirm(`Delete bus ${bus.busNumber}? This cannot be undone.`)) return;
    setFeedback('');
    setError('');
    try {
      await deleteAdminBus(bus._id);
      setFeedback(`Bus ${bus.busNumber} deleted.`);
      await loadBuses(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Cannot delete bus.');
    }
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Manage Buses</h1>
          <p style={{ fontSize: '13.5px' }}>Register buses, configure seating & amenities, and control fleet status</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          + Add New Bus
        </button>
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

      {/* Search & Filter Bar */}
      <div className="rr-admin-panel-card" style={{ marginBottom: '18px', padding: '16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadBuses(1);
          }}
          className="rr-admin-filters"
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search by bus number, name, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: '220px', flex: 1 }}
          />
          <select className="form-select" value={busTypeFilter} onChange={(e) => setBusTypeFilter(e.target.value)} style={{ width: '160px' }}>
            <option value="">All Bus Types</option>
            <option value="AC">AC</option>
            <option value="Non-AC">Non-AC</option>
            <option value="Sleeper">Sleeper</option>
            <option value="Seater">Seater</option>
          </select>
          <select className="form-select" value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)} style={{ width: '165px' }}>
            <option value="">All Availability</option>
            <option value="available">Seats Available</option>
            <option value="full">Fully Booked</option>
          </select>
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: '140px' }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button type="submit" className="btn btn-navy btn-sm">
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="rr-admin-table-wrap">
        <table className="rr-admin-table">
          <thead>
            <tr>
              <th>Bus</th>
              <th>Type & Amenities</th>
              <th>Route</th>
              <th>Seats</th>
              <th>Fare</th>
              <th>Driver</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px' }}>
                  Loading buses...
                </td>
              </tr>
            ) : buses.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)' }}>
                  No buses match your filters.
                </td>
              </tr>
            ) : (
              buses.map((bus) => (
                <tr key={bus._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{bus.busNumber}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{bus.busName}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{bus.busType}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {(bus.amenities || []).slice(0, 3).join(', ')}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {bus.source} → {bus.destination}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {new Date(bus.departureTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} •{' '}
                      {new Date(bus.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>
                      {bus.availableCount} / {bus.totalSeats} free
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {bus.occupancyPercent}% occupied
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>₹{bus.fare}</td>
                  <td>
                    {bus.assignedDriver ? (
                      <span style={{ fontSize: '12.5px', fontWeight: 600 }}>{bus.assignedDriver.fullName}</span>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#94A3B8' }}>Unassigned</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={bus.isActive ? 'active' : 'inactive'} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Link to={`/admin/buses/${bus._id}`} className="btn btn-outline btn-sm">
                        Details
                      </Link>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditModal(bus)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleStatus(bus)}>
                        {bus.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: 'var(--danger)', borderColor: '#FECACA' }}
                        onClick={() => handleDelete(bus)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar page={page} pages={pages} total={total} onPageChange={(p) => loadBuses(p)} />

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="rr-admin-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="rr-admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '20px', marginBottom: '16px' }}>
              {editingBus ? `Edit Bus ${editingBus.busNumber}` : 'Add New Bus'}
            </h3>

            {formError && (
              <div style={{ background: '#FEF2F2', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="rr-admin-form-grid">
                <div className="form-group">
                  <label className="form-label">Registration / Bus Number *</label>
                  <input className="form-input" value={form.busNumber} onChange={(e) => setForm({ ...form, busNumber: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Bus Name / Operator *</label>
                  <input className="form-input" value={form.busName} onChange={(e) => setForm({ ...form, busName: e.target.value, operator: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Bus Type *</label>
                  <select className="form-select" value={form.busType} onChange={(e) => setForm({ ...form, busType: e.target.value })}>
                    <option value="AC Sleeper">AC Sleeper</option>
                    <option value="AC Seater">AC Seater</option>
                    <option value="Non-AC Sleeper">Non-AC Sleeper</option>
                    <option value="Non-AC Seater">Non-AC Seater</option>
                    <option value="Volvo Multi-Axle AC Sleeper (2+1)">Volvo Multi-Axle AC Sleeper (2+1)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Total Seating Capacity *</label>
                  <input type="number" min="1" max="100" className="form-input" value={form.totalSeats} onChange={(e) => setForm({ ...form, totalSeats: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Source City *</label>
                  <input className="form-input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination City *</label>
                  <input className="form-input" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Departure Time *</label>
                  <input type="datetime-local" className="form-input" value={form.departureTime} onChange={(e) => setForm({ ...form, departureTime: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Arrival Time *</label>
                  <input type="datetime-local" className="form-input" value={form.arrivalTime} onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Ticket Fare (INR) *</label>
                  <input type="number" min="1" className="form-input" value={form.fare} onChange={(e) => setForm({ ...form, fare: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Operational Status</label>
                  <select className="form-select" value={form.isActive ? 'active' : 'inactive'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Amenities (comma-separated)</label>
                <input className="form-input" value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Bus Image URL (optional)</label>
                <input className="form-input" placeholder="https://..." value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingBus ? 'Update Bus' : 'Create Bus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
