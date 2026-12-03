import { useState, useEffect } from 'react';
import { fetchAdminNotifications, markAdminNotificationsRead } from '../../api/admin';

const TYPE_LABELS = {
  ALL: 'All Alerts',
  booking: 'New Bookings',
  cancellation: 'Cancellations',
  payment_success: 'Successful Payments',
  payment_failed: 'Failed Payments',
  passenger: 'Registrations',
  system_alert: 'System Alerts',
};

export default function AdminNotifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminNotifications();
      setItems(res.items || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (keys) => {
    try {
      await markAdminNotificationsRead(keys);
      const keySet = new Set(keys);
      setItems((prev) => prev.map((n) => (keySet.has(n.key) ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - keys.length));
    } catch {
      setError('Could not update notification read state.');
    }
  };

  const handleMarkAllRead = () => {
    const unreadKeys = items.filter((n) => !n.read).map((n) => n.key);
    if (unreadKeys.length === 0) return;
    handleMarkRead(unreadKeys);
  };

  const filtered = filter === 'ALL' ? items : items.filter((n) => n.type === filter);

  const severityColors = {
    success: { bg: '#ECFDF5', border: '#A7F3D0', badge: '#16A36A' },
    danger: { bg: '#FEF2F2', border: '#FECACA', badge: '#EF4444' },
    warning: { bg: '#FFFBEB', border: '#FDE68A', badge: '#F59E0B' },
    info: { bg: '#EFF6FF', border: '#BFDBFE', badge: '#2864D8' },
  };

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Notifications</h1>
          <p style={{ fontSize: '13.5px' }}>
            Live system activity for bookings, cancellations, Razorpay payments, registrations, and fleet alerts ({unreadCount} unread)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadNotifications}>
            ↻ Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={unreadCount === 0} onClick={handleMarkAllRead}>
            Mark All Read
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {Object.entries(TYPE_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`btn btn-sm ${filter === key ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13.5px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="rr-admin-panel-card" style={{ padding: '40px', textAlign: 'center' }}>
          Loading notifications...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rr-admin-panel-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No notifications in this category.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map((n) => {
            const palette = severityColors[n.severity] || severityColors.info;
            return (
              <div
                key={n.key}
                className="rr-admin-panel-card"
                style={{
                  padding: '16px 20px',
                  borderLeft: `4px solid ${palette.badge}`,
                  background: n.read ? '#ffffff' : palette.bg,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ fontSize: '14.5px', color: 'var(--primary)' }}>{n.title}</strong>
                    {!n.read && (
                      <span className="badge badge-accent" style={{ fontSize: '10px', padding: '2px 8px' }}>
                        NEW
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {n.message}
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#94A3B8', marginTop: '4px' }}>
                    {new Date(n.timestamp).toLocaleString('en-IN')}
                  </div>
                </div>
                {!n.read && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleMarkRead([n.key])}>
                    Mark Read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
