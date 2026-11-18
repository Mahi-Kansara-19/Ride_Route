import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProfile, updateProfile } from '../api';

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '9876543210',
    gender: 'Male',
    city: 'Ahmedabad',
    seatPref: 'Window',
    busPref: 'Volvo Multi-Axle AC Sleeper',
  });

  useEffect(() => {
    getProfile().then((userData) => {
      setUser(userData);
      setForm((prev) => ({
        ...prev,
        name: userData?.name || 'Mahi',
        email: userData?.email || 'mahi@example.com',
        phone: userData?.phone || prev.phone,
        gender: userData?.gender || prev.gender,
        city: userData?.city || prev.city,
        seatPref: userData?.seatPref || prev.seatPref,
        busPref: userData?.busPref || prev.busPref,
      }));
    });
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = (e) => {
    e.preventDefault();
    const updated = updateProfile(form);
    setUser(updated);
    setIsEditing(false);
    setSuccessMsg('Profile details updated successfully!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'M';
  const joinDate = user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'November 2026';

  return (
    <div style={{ backgroundColor: 'var(--background)', padding: '50px 0 90px', minHeight: 'calc(100vh - 74px)' }}>
      <div className="rr-container" style={{ maxWidth: '960px' }}>
        
        {/* Profile Header Banner */}
        <div className="card" style={{ padding: '36px', marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            {/* Big Avatar */}
            <div
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--secondary), var(--accent))',
                color: '#fff',
                fontSize: '36px',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 20px rgba(40, 100, 216, 0.35)',
              }}
            >
              {initial}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                <h1 style={{ fontSize: '28px', color: 'var(--primary)', margin: 0 }}>
                  {user?.name || 'Mahi'}
                </h1>
                <span className="badge badge-success" style={{ fontSize: '11px' }}>
                  ✓ Verified Passenger
                </span>
              </div>
              <div style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
                {user?.email || 'mahi@example.com'}
              </div>
              <div style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
                Member since {joinDate}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/dashboard" className="btn btn-outline">
              My Bookings
            </Link>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="btn btn-primary"
            >
              {isEditing ? 'Cancel Edit' : 'Edit Profile'}
            </button>
          </div>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div style={{ background: '#E8F5E9', color: 'var(--success)', padding: '14px 20px', borderRadius: '12px', border: '1px solid #A7F3D0', fontWeight: 600, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>✓</span> {successMsg}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px', alignItems: 'start' }}>
          
          {/* LEFT: Personal Information Form */}
          <div className="card" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', color: 'var(--primary)' }}>Personal Information</h3>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                {isEditing ? 'Editing Mode' : 'Read Only'}
              </span>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  name="name"
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  name="email"
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    name="phone"
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={handleChange}
                    disabled={!isEditing}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    name="gender"
                    className="form-select"
                    value={form.gender}
                    onChange={handleChange}
                    disabled={!isEditing}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Home City</label>
                <input
                  name="city"
                  type="text"
                  className="form-input"
                  value={form.city}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </div>

              {isEditing && (
                <div style={{ marginTop: '10px' }}>
                  <button type="submit" className="btn btn-accent btn-lg" style={{ width: '100%' }}>
                    Save Profile Changes
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* RIGHT: Travel Preferences & Quick Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Travel Preferences */}
            <div className="card" style={{ padding: '28px' }}>
              <h3 style={{ fontSize: '18px', color: 'var(--primary)', marginBottom: '16px' }}>
                Travel Preferences
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Preferred Seating</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--primary)', marginTop: '4px' }}>
                    💺 {form.seatPref} Seat
                  </div>
                </div>

                <div style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Preferred Fleet</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--primary)', marginTop: '4px' }}>
                    🚌 {form.busPref}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Notification Alerts</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--success)', marginTop: '4px' }}>
                    📲 SMS & Email Booking Alerts Active
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Rewards Card */}
            <div
              className="card"
              style={{
                padding: '24px',
                background: 'linear-gradient(135deg, #142B4A 0%, #1E3E6B 100%)',
                color: '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <span style={{ fontSize: '13px', textTransform: 'uppercase', color: '#93C5FD', fontWeight: 700 }}>
                  RideRoute Rewards
                </span>
                <span className="badge badge-accent">Gold Tier</span>
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                350 <span style={{ fontSize: '16px', fontWeight: 400 }}>Miles</span>
              </div>
              <p style={{ fontSize: '13px', color: '#BFDBFE', marginTop: '6px' }}>
                Earn 50 miles per booking towards instant ticket discounts.
              </p>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
