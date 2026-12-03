import { useState, useEffect } from 'react';
import {
  fetchAdminRoutes,
  fetchAdminBuses,
  createAdminRoute,
  updateAdminRoute,
  toggleAdminRouteStatus,
  deleteAdminRoute,
} from '../../api/admin';
import { PaginationBar, StatusBadge } from './AdminCharts';

function toDateTimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 16);
}

const EMPTY_ROUTE = {
  source: '',
  destination: '',
  departureTime: '',
  arrivalTime: '',
  travelDuration: '',
  distanceKm: 0,
  busId: '',
  ticketPrice: 850,
  isActive: true,
};

export default function AdminRoutes() {
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ROUTE);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const [routesRes, busesRes] = await Promise.all([
        fetchAdminRoutes({
          search,
          source: sourceFilter,
          destination: destinationFilter,
          status: statusFilter,
          page: targetPage,
          limit: 12,
        }),
        fetchAdminBuses({ limit: 100 }),
      ]);
      setRoutes(routesRes.items || []);
      setTotal(routesRes.total || 0);
      setPage(routesRes.page || 1);
      setPages(routesRes.pages || 1);
      setBuses(busesRes.items || []);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load routes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, [statusFilter]);

  const openCreate = () => {
    const dep = new Date(Date.now() + 24 * 60 * 60 * 1000);
    dep.setHours(20, 30, 0, 0);
    const arr = new Date(dep.getTime() + 7 * 60 * 60 * 1000);
    setEditing(null);
    setForm({
      ...EMPTY_ROUTE,
      departureTime: toDateTimeLocal(dep),
      arrivalTime: toDateTimeLocal(arr),
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (route) => {
    setEditing(route);
    setForm({
      source: route.source || '',
      destination: route.destination || '',
      departureTime: toDateTimeLocal(route.departureTime),
      arrivalTime: toDateTimeLocal(route.arrivalTime),
      travelDuration: route.travelDuration || '',
      distanceKm: route.distanceKm || 0,
      busId: route.bus?._id || '',
      ticketPrice: route.ticketPrice || 850,
      isActive: route.isActive !== false,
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
        distanceKm: Number(form.distanceKm) || 0,
        ticketPrice: Number(form.ticketPrice),
        departureTime: new Date(form.departureTime).toISOString(),
        arrivalTime: new Date(form.arrivalTime).toISOString(),
      };
      if (editing) {
        await updateAdminRoute(editing._id, payload);
        setFeedback(`Route ${form.source} → ${form.destination} updated.`);
      } else {
        await createAdminRoute(payload);
        setFeedback(`Route ${form.source} → ${form.destination} created.`);
      }
      setModalOpen(false);
      await loadData(page);
    } catch (err) {
      setFormError(err?.response?.data?.error || 'Could not save route.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (route) => {
    setError('');
    setFeedback('');
    try {
      await toggleAdminRouteStatus(route._id, !(route.isActive !== false));
      setFeedback(`Route ${route.source} → ${route.destination} status updated.`);
      await loadData(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not update route status.');
    }
  };

  const handleDelete = async (route) => {
    if (!window.confirm(`Delete route ${route.source} → ${route.destination}?`)) return;
    setError('');
    setFeedback('');
    try {
      await deleteAdminRoute(route._id);
      setFeedback('Route deleted successfully.');
      await loadData(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Cannot delete route.');
    }
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Manage Routes</h1>
          <p style={{ fontSize: '13.5px' }}>Schedule source/destination routes, pricing, and bus assignments</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Add Route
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

      <div className="rr-admin-panel-card" style={{ marginBottom: '18px', padding: '16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData(1);
          }}
          className="rr-admin-filters"
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search routes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: '180px', flex: 1 }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Source city"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            style={{ width: '150px' }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Destination city"
            value={destinationFilter}
            onChange={(e) => setDestinationFilter(e.target.value)}
            style={{ width: '150px' }}
          />
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: '140px' }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button type="submit" className="btn btn-navy btn-sm">
            Filter
          </button>
        </form>
      </div>

      <div className="rr-admin-table-wrap">
        <table className="rr-admin-table">
          <thead>
            <tr>
              <th>Route</th>
              <th>Schedule</th>
              <th>Duration & Distance</th>
              <th>Assigned Bus</th>
              <th>Ticket Price</th>
              <th>Bookings</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px' }}>
                  Loading routes...
                </td>
              </tr>
            ) : routes.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)' }}>
                  No routes found.
                </td>
              </tr>
            ) : (
              routes.map((r) => (
                <tr key={r._id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    {r.source} → {r.destination}
                  </td>
                  <td>
                    <div style={{ fontSize: '12.5px', fontWeight: 600 }}>
                      Dep: {new Date(r.departureTime).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Arr: {new Date(r.arrivalTime).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td>
                    <div>{r.travelDuration || '—'}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {r.distanceKm ? `${r.distanceKm} km` : 'Standard highway'}
                    </div>
                  </td>
                  <td>
                    {r.bus ? (
                      <div>
                        <div style={{ fontWeight: 700 }}>{r.bus.busNumber}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{r.bus.busType}</div>
                      </div>
                    ) : (
                      <span style={{ color: '#94A3B8' }}>Unassigned</span>
                    )}
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--accent)' }}>₹{r.ticketPrice}</td>
                  <td>{r.bookingsCount || 0}</td>
                  <td><StatusBadge status={r.isActive ? 'active' : 'inactive'} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(r)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggle(r)}>
                        {r.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: 'var(--danger)', borderColor: '#FECACA' }}
                        onClick={() => handleDelete(r)}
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

      <PaginationBar page={page} pages={pages} total={total} onPageChange={(p) => loadData(p)} />

      {modalOpen && (
        <div className="rr-admin-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="rr-admin-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '20px', marginBottom: '16px' }}>
              {editing ? `Edit Route (${editing.source} → ${editing.destination})` : 'Add New Route'}
            </h3>

            {formError && (
              <div style={{ background: '#FEF2F2', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="rr-admin-form-grid">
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
                  <label className="form-label">Travel Duration (auto if empty)</label>
                  <input className="form-input" placeholder="e.g. 8h 30m" value={form.travelDuration} onChange={(e) => setForm({ ...form, travelDuration: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Distance (km)</label>
                  <input type="number" min="0" className="form-input" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Bus</label>
                  <select className="form-select" value={form.busId} onChange={(e) => setForm({ ...form, busId: e.target.value })}>
                    <option value="">-- Unassigned --</option>
                    {buses.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.busNumber} ({b.source} → {b.destination})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Ticket Price (INR) *</label>
                  <input type="number" min="1" className="form-input" value={form.ticketPrice} onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })} required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Route Status</label>
                <select className="form-select" value={form.isActive ? 'active' : 'inactive'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editing ? 'Update Route' : 'Create Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
