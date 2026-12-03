import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [user, setUser] = useState(null);

  const token = localStorage.getItem('token');
  const isAuth = !!token;

  useEffect(() => {
    const savedUserStr = localStorage.getItem('user');
    if (savedUserStr) {
      try {
        setUser(JSON.parse(savedUserStr));
      } catch (e) {
        setUser(null);
      }
    } else {
      setUser(null);
    }
  }, [location, isAuth]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setProfileDropdownOpen(false);
    navigate('/login');
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Search Buses', path: '/search' },
    { name: 'My Bookings', path: '/dashboard' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  // Get user initial and display name
  const displayName = user?.name || 'My Account';
  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';

  return (
    <nav className="rr-navbar">
      <div className="rr-container rr-nav-inner">
        {/* Brand Logo */}
        <Link to="/" className="rr-logo" onClick={() => setMobileMenuOpen(false)}>
          <div className="rr-logo-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 6v6"></path>
              <path d="M16 6v6"></path>
              <path d="M4 6h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"></path>
              <circle cx="7" cy="18" r="2"></circle>
              <circle cx="17" cy="18" r="2"></circle>
            </svg>
          </div>
          <span>Ride<span style={{ color: 'var(--secondary)' }}>Route</span></span>
        </Link>

        {/* Desktop Nav Links */}
        <div className={`rr-nav-links ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`rr-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.name}
              </Link>
            );
          })}
        </div>

        {/* User Auth Actions / Dynamic Profile Menu */}
        <div className="rr-user-menu" style={{ position: 'relative' }}>
          {isAuth ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {/* Profile Dropdown Trigger */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#F1F5F9',
                    border: '1px solid var(--border)',
                    padding: '6px 14px 6px 8px',
                    borderRadius: 'var(--radius-full)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div className="rr-avatar-badge" style={{ width: '32px', height: '32px', fontSize: '14px' }}>
                    {initial}
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--primary)' }}>
                    {displayName}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {/* Dropdown Menu */}
                {profileDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '48px',
                      right: 0,
                      width: '210px',
                      background: '#ffffff',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: 'var(--shadow-xl)',
                      border: '1px solid var(--border)',
                      zIndex: 200,
                      padding: '8px 0',
                    }}
                  >
                    <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--primary)' }}>{displayName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user?.email || 'Logged in'}
                      </div>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 16px',
                        fontSize: '14px',
                        fontWeight: 600,
                        color: 'var(--primary)',
                      }}
                    >
                      <span>👤</span>
                      <span>My Profile</span>
                    </Link>

                    <Link
                      to="/dashboard"
                      onClick={() => setProfileDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 16px',
                        fontSize: '14px',
                        fontWeight: 600,
                        color: 'var(--primary)',
                      }}
                    >
                      <span>🎫</span>
                      <span>My Bookings</span>
                    </Link>

                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileDropdownOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '10px 16px',
                          fontSize: '14px',
                          fontWeight: 600,
                          color: 'var(--secondary)',
                        }}
                      >
                        <span>🛡️</span>
                        <span>Admin Console</span>
                      </Link>
                    )}

                    <div style={{ borderTop: '1px solid var(--border-light)', margin: '4px 0' }}></div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 16px',
                        fontSize: '14px',
                        fontWeight: 600,
                        color: 'var(--danger)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <span>🚪</span>
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="btn btn-ghost btn-sm"
            style={{ padding: '6px 8px', display: 'none' }}
            id="mobile-toggle-btn"
            aria-label="Toggle Navigation Menu"
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
    </nav>
  );
}
