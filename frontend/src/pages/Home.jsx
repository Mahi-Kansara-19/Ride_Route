import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { INDIAN_CITIES, isValidIndianCity } from '../utils/indianCities';

export default function Home() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    source: '',
    destination: '',
    date: today,
  });
  const [searchError, setSearchError] = useState('');

  const handleSwap = () => {
    setForm((prev) => ({
      ...prev,
      source: prev.destination,
      destination: prev.source,
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchError('');
    const src = form.source.trim();
    const dest = form.destination.trim();
    if (!src || !dest || !form.date) return;

    if (!isValidIndianCity(src) || !isValidIndianCity(dest)) {
      setSearchError('Please enter valid Indian cities (e.g., Ahmedabad, Mumbai, Surat, Pune, Delhi, Jaipur, Bengaluru, Hyderabad).');
      return;
    }

    if (src.toLowerCase() === dest.toLowerCase()) {
      setSearchError('Origin and destination cities cannot be identical.');
      return;
    }

    if (form.date < today) {
      setSearchError('Past dates cannot be booked. Please select today or an upcoming date.');
      return;
    }

    const params = new URLSearchParams({
      source: src,
      destination: dest,
      date: form.date,
    });
    navigate(`/search?${params.toString()}`);
  };

  const selectQuickRoute = (src, dest) => {
    setForm((prev) => ({
      ...prev,
      source: src,
      destination: dest,
    }));
    const params = new URLSearchParams({
      source: src,
      destination: dest,
      date: form.date || today,
    });
    navigate(`/search?${params.toString()}`);
  };

  const popularRoutes = [
    {
      source: 'Ahmedabad',
      destination: 'Mumbai',
      fare: '₹850',
      duration: '8h 30m',
      dailyBuses: 16,
      type: 'AC Sleeper / Multi-Axle',
    },
    {
      source: 'Ahmedabad',
      destination: 'Surat',
      fare: '₹450',
      duration: '4h 15m',
      dailyBuses: 24,
      type: 'Volvo AC Seater',
    },
    {
      source: 'Ahmedabad',
      destination: 'Pune',
      fare: '₹1,150',
      duration: '11h 45m',
      dailyBuses: 10,
      type: 'Premium Sleeper (2+1)',
    },
    {
      source: 'Mumbai',
      destination: 'Pune',
      fare: '₹380',
      duration: '3h 30m',
      dailyBuses: 32,
      type: 'Express AC / Electric',
    },
    {
      source: 'Delhi',
      destination: 'Jaipur',
      fare: '₹550',
      duration: '5h 15m',
      dailyBuses: 20,
      type: 'Super Luxury Volvo',
    },
    {
      source: 'Bengaluru',
      destination: 'Hyderabad',
      fare: '₹950',
      duration: '9h 00m',
      dailyBuses: 18,
      type: 'Scania Multi-Axle AC',
    },
  ];

  return (
    <div style={{ width: '100%' }}>
      {/* 1. Hero Section */}
      <section className="rr-hero-section">
        <div className="rr-container">
          <div className="rr-hero-grid">
            {/* Left Column: Hero Text & CTAs */}
            <div>
              <div className="rr-hero-badge">
                <span className="pulse"></span>
                <span>YOUR JOURNEY, OUR PRIORITY</span>
              </div>

              <h1 className="rr-hero-title">
                Travel <span className="highlight">Beyond Ordinary.</span>
              </h1>

              <p className="rr-hero-desc">
                Discover comfortable rides, explore new destinations, and book your next journey effortlessly with RideRoute. Real-time seat selection with zero convenience fees.
              </p>

              <div className="rr-hero-actions">
                <a href="#search-widget" className="btn btn-primary btn-lg">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  Explore Buses
                </a>
                <a href="#how-it-works" className="btn btn-outline btn-lg">
                  How It Works
                </a>
              </div>

              {/* Trust Indicators */}
              <div className="rr-hero-trust">
                <div className="rr-trust-item">
                  <span className="rr-trust-icon">✓</span>
                  <span>Instant E-Tickets</span>
                </div>
                <div className="rr-trust-item">
                  <span className="rr-trust-icon">✓</span>
                  <span>Choice of Seats</span>
                </div>
                <div className="rr-trust-item">
                  <span className="rr-trust-icon">✓</span>
                  <span>100% Refund Guarantee</span>
                </div>
              </div>
            </div>

            {/* Right Column: Visual Luxury Coach & Floating Badges */}
            <div className="rr-hero-visual">
              <div className="rr-hero-image-wrapper">
                {/* Stylized Modern Coach Illustration / Graphic */}
                <div style={{ position: 'relative', width: '100%', height: '100%', background: 'linear-gradient(145deg, #0F2037 0%, #1A3C6B 100%)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '30px', color: '#fff' }}>
                  <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(40,100,216,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 6v6"></path>
                      <path d="M16 6v6"></path>
                      <path d="M4 6h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"></path>
                      <circle cx="7" cy="18" r="2"></circle>
                      <circle cx="17" cy="18" r="2"></circle>
                    </svg>
                  </div>
                  <h3 style={{ color: '#fff', fontSize: '22px', marginBottom: '8px' }}>RideRoute Luxury Fleet</h3>
                  <p style={{ color: '#93C5FD', fontSize: '14px', textAlign: 'center', maxWidth: '280px' }}>
                    Multi-Axle Volvo & Scania buses equipped with recliners, WiFi & charging ports.
                  </p>
                  <div style={{ marginTop: '20px', display: 'flex', gap: '8px' }}>
                    <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: '12px' }}>★ 4.9/5 Rating</span>
                    <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: '12px' }}>Live GPS Tracking</span>
                  </div>
                </div>

                {/* Floating Micro-Card Top Right */}
                <div className="rr-float-card top-right">
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#E8F5E9', color: '#16A36A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                    ✓
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>Easy Online Booking</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Instant Seat Reservation</div>
                  </div>
                </div>

                {/* Floating Micro-Card Bottom Left */}
                <div className="rr-float-card bottom-left">
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#E8F0FE', color: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                    ⚡
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>Instant E-Tickets</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Download PDF & SMS</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Prominent Overlapping Bus Search Panel */}
      <section className="rr-search-widget-wrap" id="search-widget">
        <div className="rr-container">
          <div className="rr-search-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent)' }}></span>
                <h3 style={{ fontSize: '18px', color: 'var(--primary)' }}>Search Intercity Buses</h3>
              </div>
              <span className="badge badge-primary">Best Price Guaranteed</span>
            </div>

            <form onSubmit={handleSearch} className="rr-search-form">
              {/* FROM field */}
              <div className="form-group">
                <label className="form-label">From (Origin City)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    list="indian-cities"
                    className="form-input"
                    placeholder="e.g. Ahmedabad, Mumbai"
                    value={form.source}
                    onChange={(e) => { setSearchError(''); setForm({ ...form, source: e.target.value }); }}
                    required
                  />
                </div>
              </div>

              {/* Swap Button */}
              <div>
                <button
                  type="button"
                  className="rr-swap-btn"
                  onClick={handleSwap}
                  title="Swap Origin and Destination"
                >
                  ⇄
                </button>
              </div>

              {/* TO field */}
              <div className="form-group">
                <label className="form-label">To (Destination)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    list="indian-cities"
                    className="form-input"
                    placeholder="e.g. Mumbai, Pune, Surat"
                    value={form.destination}
                    onChange={(e) => { setSearchError(''); setForm({ ...form, destination: e.target.value }); }}
                    required
                  />
                </div>
              </div>

              {/* DATE field */}
              <div className="form-group">
                <label className="form-label">Journey Date</label>
                <input
                  type="date"
                  className="form-input"
                  min={today}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>

              {/* Search Submit Button */}
              <div>
                <button type="submit" className="btn btn-accent btn-lg" style={{ width: '100%', minWidth: '170px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  Search Buses
                </button>
              </div>
            </form>

            <datalist id="indian-cities">
              {INDIAN_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>

            {searchError && (
              <div style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: '13px', fontWeight: 600 }}>
                ⚠️ {searchError}
              </div>
            )}

            {/* Quick City Tags */}
            <div className="rr-city-tags">
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Popular Hubs:
              </span>
              {['Ahmedabad', 'Mumbai', 'Surat', 'Pune', 'Delhi', 'Jaipur', 'Bengaluru', 'Hyderabad'].map((city) => (
                <button
                  key={city}
                  type="button"
                  className="rr-city-tag-btn"
                  onClick={() => {
                    if (!form.source) {
                      setForm((prev) => ({ ...prev, source: city }));
                    } else {
                      setForm((prev) => ({ ...prev, destination: city }));
                    }
                  }}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Popular Destinations Section */}
      <section style={{ padding: '90px 0 60px' }}>
        <div className="rr-container">
          <div className="rr-section-header">
            <span className="badge badge-primary" style={{ marginBottom: '12px' }}>Trending Travels</span>
            <h2>Where Would You Like to Go?</h2>
            <p>Explore high-frequency popular routes across India with guaranteed luxury seating and verified operators.</p>
          </div>

          <div className="rr-routes-grid">
            {popularRoutes.map((route, idx) => (
              <div key={idx} className="rr-route-card">
                <div>
                  <div className="rr-route-cities">
                    <span>{route.source}</span>
                    <span style={{ color: 'var(--secondary)' }}>➔</span>
                    <span>{route.destination}</span>
                  </div>
                  <div className="rr-route-meta">
                    <span>⏱ {route.duration}</span>
                    <span>🚌 {route.dailyBuses} Daily Buses</span>
                  </div>
                  <div style={{ marginBottom: '16px' }}>
                    <span className="badge badge-muted" style={{ fontSize: '11px' }}>
                      {route.type}
                    </span>
                  </div>
                </div>

                <div className="rr-route-footer">
                  <div className="rr-route-fare">
                    <span>Fares from</span>
                    <strong>{route.fare}</strong>
                  </div>
                  <button
                    onClick={() => selectQuickRoute(route.source, route.destination)}
                    className="btn btn-outline btn-sm"
                  >
                    Explore Route →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose RideRoute? */}
      <section style={{ padding: '80px 0', backgroundColor: '#ffffff', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="rr-container">
          <div className="rr-section-header">
            <span className="badge badge-accent" style={{ marginBottom: '12px' }}>The RideRoute Advantage</span>
            <h2>Travel Smarter with RideRoute</h2>
            <p>Built for commuters and travelers who expect uncompromising convenience, safety, and reliability.</p>
          </div>

          <div className="rr-features-grid">
            <div className="rr-feature-card">
              <div className="rr-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              </div>
              <h3>1. Easy Booking</h3>
              <p>Book your intercity ticket in 3 straightforward clicks with transparent fares and zero hidden charges.</p>
            </div>

            <div className="rr-feature-card">
              <div className="rr-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" />
                  <path d="M3 11v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2Z" />
                  <path d="M5 18v2" />
                  <path d="M19 18v2" />
                </svg>
              </div>
              <h3>2. Choose Your Seat</h3>
              <p>Explore an interactive visual seat-map of the bus and handpick your exact window, aisle, or sleeper seat.</p>
            </div>

            <div className="rr-feature-card">
              <div className="rr-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </div>
              <h3>3. Secure Payments</h3>
              <p>Seamless simulated debit/credit checkout with unique transaction IDs and instant verified receipts.</p>
            </div>

            <div className="rr-feature-card">
              <div className="rr-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <h3>4. Instant Digital Tickets</h3>
              <p>Get a digital boarding pass with unique QR codes instantly ready to download or print anytime.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How It Works (4 Steps) */}
      <section style={{ padding: '90px 0' }} id="how-it-works">
        <div className="rr-container">
          <div className="rr-section-header">
            <span className="badge badge-primary" style={{ marginBottom: '12px' }}>Effortless Process</span>
            <h2>How RideRoute Works</h2>
            <p>From search to boarding in four seamless, stress-free stages.</p>
          </div>

          <div className="rr-steps-container">
            <div className="rr-step-card">
              <div className="rr-step-num">01</div>
              <h4>Search Your Route</h4>
              <p style={{ fontSize: '14px' }}>Enter your origin, destination, and travel date to see all verified buses in real time.</p>
            </div>

            <div className="rr-step-card">
              <div className="rr-step-num" style={{ background: 'var(--secondary)' }}>02</div>
              <h4>Select Your Seat</h4>
              <p style={{ fontSize: '14px' }}>Click on the live cabin layout to pick your preferred seats with live seat availability.</p>
            </div>

            <div className="rr-step-card">
              <div className="rr-step-num" style={{ background: 'var(--accent)' }}>03</div>
              <h4>Complete Payment</h4>
              <p style={{ fontSize: '14px' }}>Enter passenger information and complete the checkout safely with instant transaction ID.</p>
            </div>

            <div className="rr-step-card">
              <div className="rr-step-num" style={{ background: 'var(--success)' }}>04</div>
              <h4>Enjoy Your Journey</h4>
              <p style={{ fontSize: '14px' }}>Show your digital e-ticket on your mobile phone and relax in your comfortable ride.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
