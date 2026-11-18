import { Link } from 'react-router-dom';

export default function About() {
  return (
    <div style={{ backgroundColor: 'var(--background)', padding: '60px 0 90px' }}>
      <div className="rr-container" style={{ maxWidth: '900px' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <span className="badge badge-primary" style={{ marginBottom: '12px' }}>Our Mission</span>
          <h1 style={{ fontSize: '38px', color: 'var(--primary)', marginBottom: '16px' }}>
            Transforming Intercity Commute
          </h1>
          <p style={{ fontSize: '18px', maxWidth: '640px', margin: '0 auto' }}>
            RideRoute was founded with a straightforward conviction: booking a bus journey should be as effortless, transparent, and dignified as booking a premier airline flight.
          </p>
        </div>

        <div className="card" style={{ padding: '40px', marginBottom: '32px' }}>
          <h2 style={{ fontSize: '22px', marginBottom: '14px', color: 'var(--primary)' }}>Why RideRoute Exists</h2>
          <p style={{ marginBottom: '16px', lineHeight: 1.7 }}>
            Every day, millions of travelers across India commute between major business hubs and cultural capitals. Historically, commuters faced opaque pricing, inaccurate seat assignments, and unreliable operators.
          </p>
          <p style={{ marginBottom: '24px', lineHeight: 1.7 }}>
            RideRoute unites India's top verified bus operators under a unified technology platform. With live cabin schematics, real-time tracking, 256-bit encrypted checkout, and instant digital PDF ticketing, we connect every journey seamlessly.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', borderTop: '1px solid var(--border)', paddingTop: '24px', textAlign: 'center' }}>
            <div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--secondary)', fontFamily: 'var(--font-heading)' }}>50K+</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Happy Passengers</div>
            </div>
            <div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--accent)', fontFamily: 'var(--font-heading)' }}>120+</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Intercity Routes</div>
            </div>
            <div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--success)', fontFamily: 'var(--font-heading)' }}>99.4%</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>On-Time Dispatches</div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <Link to="/search" className="btn btn-primary btn-lg">
            Search Available Buses Now
          </Link>
        </div>
      </div>
    </div>
  );
}
