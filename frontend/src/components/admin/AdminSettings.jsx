import { useState, useEffect } from 'react';
import { fetchAdminSettings, updateAdminSettings } from '../../api/admin';

export default function AdminSettings() {
  const [form, setForm] = useState({
    companyName: '',
    supportEmail: '',
    supportPhone: '',
    gstPercent: 5,
    highOccupancyAlertThreshold: 85,
    enableBookingNotifications: true,
    enablePaymentAlerts: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminSettings()
      .then((res) => {
        if (res.settings) setForm(res.settings);
      })
      .catch((err) => setError(err?.response?.data?.error || 'Failed to load settings.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      const res = await updateAdminSettings({
        ...form,
        gstPercent: Number(form.gstPercent),
        highOccupancyAlertThreshold: Number(form.highOccupancyAlertThreshold),
      });
      if (res.settings) setForm(res.settings);
      setFeedback('System settings updated successfully.');
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="rr-admin-panel-card">Loading settings...</div>;
  }

  return (
    <div style={{ maxWidth: '760px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>System Settings</h1>
        <p style={{ fontSize: '13.5px' }}>Configure RideRoute operational preferences and alert thresholds</p>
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

      <form onSubmit={handleSubmit} className="rr-admin-panel-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="rr-admin-form-grid">
          <div className="form-group">
            <label className="form-label">Company Name</label>
            <input className="form-input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Support Email</label>
            <input type="email" className="form-input" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Support Phone</label>
            <input className="form-input" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">GST Rate (%)</label>
            <input type="number" min="0" max="28" className="form-input" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">High Occupancy Alert Threshold (%)</label>
            <input
              type="number"
              min="10"
              max="100"
              className="form-input"
              value={form.highOccupancyAlertThreshold}
              onChange={(e) => setForm({ ...form, highOccupancyAlertThreshold: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '6px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(form.enableBookingNotifications)}
              onChange={(e) => setForm({ ...form, enableBookingNotifications: e.target.checked })}
            />
            Enable booking & cancellation notifications
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(form.enablePaymentAlerts)}
              onChange={(e) => setForm({ ...form, enablePaymentAlerts: e.target.checked })}
            />
            Enable Razorpay payment success/failure alerts
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
