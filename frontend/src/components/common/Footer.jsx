import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="rr-footer">
      <div className="rr-container">
        <div className="rr-footer-grid">
          {/* Brand Info */}
          <div className="rr-footer-col">
            <div className="rr-logo" style={{ color: '#ffffff', marginBottom: '16px' }}>
              <div className="rr-logo-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M8 6v6" />
                  <path d="M16 6v6" />
                  <path d="M4 6h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                  <circle cx="7" cy="18" r="2" />
                  <circle cx="17" cy="18" r="2" />
                </svg>
              </div>
              <span>Ride<span style={{ color: 'var(--accent)' }}>Route</span></span>
            </div>
            <p style={{ color: '#94A3B8', fontSize: '14px', marginBottom: '20px', maxWidth: '340px' }}>
              Every Journey, Better Connected. India's premium bus reservation network offering instant digital ticketing, verified operators, and effortless travel.
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <span className="badge badge-primary" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff' }}>
                🔒 256-Bit SSL Secured
              </span>
              <span className="badge badge-accent">
                ⚡ Instant E-Ticket
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="rr-footer-col">
            <h4>Quick Links</h4>
            <ul className="rr-footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/search">Search Buses</Link></li>
              <li><Link to="/dashboard">My Bookings</Link></li>
              <li><Link to="/about">About RideRoute</Link></li>
              <li><Link to="/contact">Help & Support</Link></li>
            </ul>
          </div>

          {/* Popular Routes */}
          <div className="rr-footer-col">
            <h4>Popular Routes</h4>
            <ul className="rr-footer-links">
              <li><Link to="/search?source=Ahmedabad&destination=Mumbai">Ahmedabad → Mumbai</Link></li>
              <li><Link to="/search?source=Ahmedabad&destination=Surat">Ahmedabad → Surat</Link></li>
              <li><Link to="/search?source=Mumbai&destination=Pune">Mumbai → Pune</Link></li>
              <li><Link to="/search?source=Delhi&destination=Jaipur">Delhi → Jaipur</Link></li>
              <li><Link to="/search?source=Bengaluru&destination=Hyderabad">Bengaluru → Hyderabad</Link></li>
            </ul>
          </div>

          {/* Contact / Support */}
          <div className="rr-footer-col">
            <h4>Customer Care</h4>
            <p style={{ color: '#94A3B8', fontSize: '14px', marginBottom: '12px' }}>
              24/7 dedicated customer assistance for all bookings and refunds.
            </p>
            <div style={{ color: '#fff', fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>
              📞 1800-RIDE-ROUTE (Toll Free)
            </div>
            <div style={{ color: '#94A3B8', fontSize: '14px', marginBottom: '16px' }}>
              ✉ support@rideroute.com
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <span style={{ fontSize: '12px', color: '#64748B' }}>Available in 120+ Indian Cities</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="rr-footer-bottom">
          <div>
            © {new Date().getFullYear()} RideRoute Technologies Pvt Ltd. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <Link to="/about">Privacy Policy</Link>
            <Link to="/about">Terms of Service</Link>
            <Link to="/contact">Security</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
