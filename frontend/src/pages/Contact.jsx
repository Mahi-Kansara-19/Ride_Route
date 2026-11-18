import { useState } from 'react';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: 'Booking Support', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div style={{ backgroundColor: 'var(--background)', padding: '60px 0 90px' }}>
      <div className="rr-container" style={{ maxWidth: '820px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <span className="badge badge-accent" style={{ marginBottom: '12px' }}>Customer Support</span>
          <h1 style={{ fontSize: '36px', color: 'var(--primary)', marginBottom: '12px' }}>
            We're Here to Help
          </h1>
          <p style={{ fontSize: '16px', maxWidth: '580px', margin: '0 auto' }}>
            Have a question about your booking, route change, or refund status? Reach out to our 24/7 dedicated travel concierge.
          </p>
        </div>

        <div className="card" style={{ padding: '40px' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '30px 0' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#E8F5E9', color: 'var(--success)', fontSize: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                ✓
              </div>
              <h3 style={{ fontSize: '22px', color: 'var(--primary)', marginBottom: '8px' }}>
                Message Dispatched!
              </h3>
              <p>Our passenger support team will reply within 30 minutes to {form.email}.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Your Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Subject</label>
                <select
                  className="form-select"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                >
                  <option value="Booking Support">Booking Support & Confirmation</option>
                  <option value="Cancellation">Cancellation & Refund Request</option>
                  <option value="Seat Change">Seat Change Inquiry</option>
                  <option value="Partnership">Bus Fleet Partnership</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Message Details</label>
                <textarea
                  className="form-input"
                  rows="4"
                  placeholder="Describe your question or include your Booking ID..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  required
                ></textarea>
              </div>

              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                Send Message to Support →
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
