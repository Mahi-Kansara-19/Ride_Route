import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { getProfile } from '../../api';
import { fetchAdminNotifications } from '../../api/admin';
import './admin.css';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/admin', icon: '📊', exact: true },
  { label: 'Manage Buses', path: '/admin/buses', icon: '🚌' },
  { label: 'Manage Routes', path: '/admin/routes', icon: '🗺️' },
  { label: 'Manage Drivers', path: '/admin/drivers', icon: '🪪' },
  { label: 'Manage Bookings', path: '/admin/bookings', icon: '🎫' },
  { label: 'Manage Passengers', path: '/admin/passengers', icon: '👥' },
  { label: 'Manage Payments', path: '/admin/payments', icon: '💳' },
  { label: 'Reports & Analytics', path: '/admin/reports', icon: '📈' },
  { label: 'Notifications', path: '/admin/notifications', icon: '🔔' },
  { label: 'Settings', path: '/admin/settings', icon: '⚙️' },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminUser, setAdminUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [notifDropdown, setNotifDropdown] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }

    // Always verify role against live backend API — never trust localStorage alone
    getProfile()
      .then((profile) => {
        if (!profile || profile.role !== 'admin' || profile.isActive === false) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setAdminUser(profile);
        setCheckingAuth(false);
      })
      .catch(() => {
        navigate('/admin/login', { replace: true });
      });
  }, [navigate]);

  useEffect(() => {
    if (checkingAuth || !adminUser) return;
    fetchAdminNotifications()
      .then((res) => {
        setUnreadCount(res.unreadCount || 0);
        setRecentAlerts((res.items || []).slice(0, 5));
      })
      .catch(() => {});
  }, [checkingAuth, adminUser, location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/admin/login', { replace: true });
  };

  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--background)' }}>
        <div className="card" style={{ padding: '28px 36px', textAlign: 'center' }}>
          <h3 style={{ color: 'var(--primary)', marginBottom: '6px' }}>Verifying Admin Access...</h3>
          <p style={{ fontSize: '13px' }}>Checking authorization with RideRoute server</p>
        </div>
      </div>
    );
  }

  const currentNav =
    NAV_ITEMS.find((item) => (item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path))) ||
    NAV_ITEMS[0];

  return (
    <div className="rr-admin-shell">
      <div
        className={`rr-admin-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`rr-admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="rr-admin-brand">
          <Link to="/admin" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fff' }} onClick={() => setSidebarOpen(false)}>
            <div className="rr-logo-icon" style={{ width: '36px', height: '36px' }}>
              🚌
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '17px', lineHeight: 1.1 }}>
                Ride<span style={{ color: '#60A5FA' }}>Route</span>
              </div>
              <div style={{ fontSize: '11px', color: '#93C5FD', fontWeight: 600 }}>ADMIN CONSOLE</div>
            </div>
          </Link>
        </div>

        <nav className="rr-admin-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `rr-admin-nav-item ${isActive ? 'active' : ''}`}
            >
              <span>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.path === '/admin/notifications' && unreadCount > 0 && (
                <span
                  style={{
                    background: 'var(--accent)',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '999px',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <Link
            to="/"
            className="rr-admin-nav-item"
            style={{ marginBottom: '4px', color: '#93C5FD' }}
          >
            <span>🌐</span>
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="rr-admin-nav-item"
            style={{ color: '#FCA5A5' }}
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="rr-admin-main">
        <header className="rr-admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm rr-admin-mobile-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle Sidebar"
            >
              ☰
            </button>
            <div>
              <h2 style={{ fontSize: '18px', color: 'var(--primary)' }}>{currentNav.label}</h2>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', position: 'relative' }}>
            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setNotifDropdown(!notifDropdown)}
                style={{ position: 'relative', padding: '8px 12px' }}
                title="Notifications"
              >
                🔔
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      background: 'var(--danger)',
                      color: '#fff',
                      fontSize: '10px',
                      fontWeight: 800,
                      borderRadius: '999px',
                      padding: '2px 6px',
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifDropdown && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '44px',
                    width: '320px',
                    background: '#fff',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    boxShadow: 'var(--shadow-xl)',
                    zIndex: 350,
                    padding: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <strong style={{ fontSize: '13px', color: 'var(--primary)' }}>Recent Alerts</strong>
                    <Link
                      to="/admin/notifications"
                      onClick={() => setNotifDropdown(false)}
                      style={{ fontSize: '12px', color: 'var(--secondary)', fontWeight: 700 }}
                    >
                      View All
                    </Link>
                  </div>
                  {recentAlerts.length === 0 ? (
                    <p style={{ fontSize: '12px', padding: '12px 0' }}>No notifications yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {recentAlerts.map((n) => (
                        <div
                          key={n.key}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            background: n.read ? '#F8FAFC' : '#EFF6FF',
                            fontSize: '12px',
                          }}
                        >
                          <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{n.title}</div>
                          <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>{n.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Admin Profile Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: '#F8FAFC',
                border: '1px solid var(--border)',
                padding: '6px 14px 6px 8px',
                borderRadius: '999px',
              }}
            >
              <div className="rr-avatar-badge" style={{ width: '30px', height: '30px', fontSize: '13px' }}>
                {adminUser?.name?.charAt(0)?.toUpperCase() || 'A'}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>
                  {adminUser?.name || 'Admin'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Administrator</div>
              </div>
            </div>
          </div>
        </header>

        <main className="rr-admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
