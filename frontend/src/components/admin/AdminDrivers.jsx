import { useState, useEffect } from 'react';
import {
  fetchAdminDrivers,
  fetchAdminBuses,
  createAdminDriver,
  updateAdminDriver,
  toggleAdminDriverStatus,
  deleteAdminDriver,
} from '../../api/admin';
import { PaginationBar, StatusBadge } from './AdminCharts';

const EMPTY_DRIVER = {
  fullName: '',
  contactNumber: '',
  email: '',
  licenseNumber: '',
  assignedBus: '',
  availabilityStatus: 'available',
  isActive: true,
};

function maskLicense(lic) {
  if (!lic) return '—';
  const str = String(lic);
  if (str.length <= 4) return str;
  return `${'•'.repeat(Math.max(2, str.length - 4))}${str.slice(-4)}`;
}

export default function AdminDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_DRIVER);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const [driversRes, busesRes] = await Promise.all([
        fetchAdminDrivers({
          search,
          status: statusFilter,
          availability: availabilityFilter,
          page: targetPage,
          limit: 12,
        }),
        fetchAdminBuses({ limit: 100 }),
      ]);
      setDrivers(driversRes.items || []);
      setTotal(driversRes.total || 0);
      setPage(driversRes.page || 1);
      setPages(driversRes.pages || 1);
      setBuses(busesRes.items || []);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load drivers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, [statusFilter, availabilityFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_DRIVER);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      fullName: d.fullName || '',
      contactNumber: d.contactNumber || '',
      email: d.email || '',
      licenseNumber: d.licenseNumber || '',
      assignedBus: d.assignedBus?._id || '',
      availabilityStatus: d.availabilityStatus || 'available',
      isActive: d.isActive !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await updateAdminDriver(editing._id, form);
        setFeedback(`Driver ${form.fullName} updated.`);
      } else {
        await createAdminDriver(form);
        setFeedback(`Driver ${form.fullName} added.`);
      }
      setModalOpen(false);
      await loadData(page);
    } catch (err) {
      setFormError(err?.response?.data?.error || 'Could not save driver.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (driver) => {
    setError('');
    setFeedback('');
    try {
      await toggleAdminDriverStatus(driver._id, !(driver.isActive !== false));
      setFeedback(`Driver ${driver.fullName} status updated.`);
      await loadData(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not update driver status.');
    }
  };

  const handleDelete = async (driver) => {
    if (!window.confirm(`Delete driver ${driver.fullName}?`)) return;
    setError('');
    setFeedback('');
    try {
      await deleteAdminDriver(driver._id);
      setFeedback('Driver removed successfully.');
      await loadData(page);
    } catch (err) {
      setError(err?.response?.data?.error || 'Cannot delete driver.');
    }
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Manage Drivers</h1>
          <p style={{ fontSize: '13.5px' }}>Onboard drivers, assign buses, and track availability</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Add Driver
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
            placeholder="Search by name, phone, email, or licence..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: '220px', flex: 1 }}
          />
          <select className="form-select" value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)} style={{ width: '160px' }}>
            <option value="">All Availability</option>
            <option value="available">Available</option>
            <option value="on_trip">On Trip</option>
            <option value="off_duty">Off Duty</option>
          </select>
          <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: '140px' }}>
            <option value="">All Accounts</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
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
              <th>Driver Name</th>
              <th>Contact</th>
              <th>Licence Number</th>
              <th>Assigned Bus</th>
              <th>Availability</th>
              <th>Account</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px' }}>
                  Loading drivers...
                </td>
              </tr>
            ) : drivers.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)' }}>
                  No drivers registered yet.
                </td>
              </tr>
            ) : (
              drivers.map((d) => (
                <tr key={d._id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{d.fullName}</td>
                  <td>
                    <div>{d.contactNumber}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{d.email}</div>
                  </td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{maskLicense(d.licenseNumber)}</td>
                  <td>
                    {d.assignedBus ? (
                      <div>
                        <div style={{ fontWeight: 700 }}>{d.assignedBus.busNumber}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          {d.assignedBus.source} → {d.assignedBus.destination}
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: '#94A3B8' }}>Unassigned</span>
                    )}
                  </td>
                  <td><StatusBadge status={d.availabilityStatus} /></td>
                  <td><StatusBadge status={d.isActive !== false ? 'active' : 'inactive'} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(d)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggle(d)}>
                        {d.isActive !== false ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: 'var(--danger)', borderColor: '#FECACA' }}
                        onClick={() => handleDelete(d)}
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
              {editing ? `Edit Driver — ${editing.fullName}` : 'Add New Driver'}
            </h3>

            {formError && (
              <div style={{ background: '#FEF2F2', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="rr-admin-form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Number *</label>
                  <input className="form-input" value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Driving Licence Number *</label>
                  <input className="form-input" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Bus</label>
                  <select className="form-select" value={form.assignedBus} onChange={(e) => setForm({ ...form, assignedBus: e.target.value })}>
                    <option value="">-- Unassigned --</option>
                    {buses.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.busNumber} ({b.source} → {b.destination})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Availability Status</label>
                  <select className="form-select" value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}>
                    <option value="available">Available</option>
                    <option value="on_trip">On Trip</option>
                    <option value="off_duty">Off Duty</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Account Status</label>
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
                  {saving ? 'Saving...' : editing ? 'Update Driver' : 'Add Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
