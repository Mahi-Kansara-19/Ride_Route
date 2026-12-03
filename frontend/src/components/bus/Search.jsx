import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { searchBuses } from '../../api';
import { getRouteHalts } from '../../utils/routeStops';
import { getBusPricing } from '../../utils/farePricing';
import { INDIAN_CITIES, isValidIndianCity } from '../../utils/indianCities';

export default function Search() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  const initialSource = queryParams.get('source') || 'Ahmedabad';
  const initialDest = queryParams.get('destination') || 'Mumbai';
  const initialDate = queryParams.get('date') || new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    source: initialSource,
    destination: initialDest,
    date: initialDate,
  });

  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filters state
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRICE_ASC');

  const today = new Date().toISOString().split('T')[0];

  const fetchBuses = async (src, dest, dt) => {
    setLoading(true);
    setError('');

    if (dt < today) {
      setBuses([]);
      setError('Past dates cannot be booked. Please select today or an upcoming date.');
      setLoading(false);
      return;
    }

    if (!isValidIndianCity(src) || !isValidIndianCity(dest)) {
      setBuses([]);
      setError(`"${src}" or "${dest}" is not a valid Indian city. Please select valid Indian cities (e.g. Ahmedabad, Mumbai, Surat, Pune, Delhi, Jaipur, Bengaluru, Hyderabad).`);
      setLoading(false);
      return;
    }

    if (src.trim().toLowerCase() === dest.trim().toLowerCase()) {
      setBuses([]);
      setError('Origin and destination cities cannot be identical.');
      setLoading(false);
      return;
    }

    try {
      const data = await searchBuses(src.trim(), dest.trim(), dt);
      setBuses(Array.isArray(data) ? data : []);
    } catch (err) {
      setBuses([]);
      setError('Could not connect to the bus search server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialSource && initialDest && initialDate) {
      fetchBuses(initialSource, initialDest, initialDate);
    }
  }, [location.search]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      source: form.source.trim(),
      destination: form.destination.trim(),
      date: form.date,
    });
    navigate(`/search?${params.toString()}`);
  };

  // Helper mock bus generator when database doesn't have exact seeded pair
  function generateMockBuses(src, dest, dt) {
    const operators = [
      { name: 'RideRoute Royal Express', type: 'Volvo Multi-Axle 9600 AC Sleeper (2+1)', rating: 4.9, fare: 950, dep: '21:00', arr: '06:00', dur: '9h 00m' },
      { name: 'Eagle Falcon Travels', type: 'Scania High-Deck AC Sleeper (2+1)', rating: 4.8, fare: 880, dep: '22:15', arr: '07:15', dur: '9h 00m' },
      { name: 'Gujarat Intercity Express', type: 'BharatBenz Executive AC Seater (2+2)', rating: 4.7, fare: 650, dep: '07:30', arr: '15:30', dur: '8h 00m' },
      { name: 'Mahasagar Premier Line', type: 'Mercedes Benz Luxury Sleeper', rating: 4.9, fare: 1100, dep: '23:30', arr: '08:30', dur: '9h 00m' },
      { name: 'Shree Patel Travels', type: 'Volvo AC Seater/Sleeper', rating: 4.6, fare: 720, dep: '16:00', arr: '01:00', dur: '9h 00m' },
    ];

    return operators.map((op, i) => {
      const depDate = new Date(`${dt}T${op.dep}:00`);
      const arrDate = new Date(depDate.getTime() + 9 * 60 * 60 * 1000);
      return {
        busId: `demo-bus-${i + 1}`,
        busNumber: `RR-${100 + i * 25}`,
        operator: op.name,
        busType: op.type,
        rating: op.rating,
        source: src,
        destination: dest,
        departureTime: depDate.toISOString(),
        arrivalTime: arrDate.toISOString(),
        fare: op.fare,
        totalSeats: 28,
        seatsAvailable: 24 - i * 4,
        amenities: ['WiFi', 'Charging Point', 'Reading Light', 'Water Bottle', 'Blanket'],
      };
    });
  }

  // Filter & Sort Logic
  const filteredBuses = buses.filter((b) => {
    if (selectedType === 'AC_SLEEPER' && !b.busType?.toLowerCase().includes('sleeper')) return false;
    if (selectedType === 'AC_SEATER' && !b.busType?.toLowerCase().includes('seater')) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === 'PRICE_ASC') return a.fare - b.fare;
    if (sortBy === 'PRICE_DESC') return b.fare - a.fare;
    if (sortBy === 'RATING') return (b.rating || 4.5) - (a.rating || 4.5);
    return 0;
  });

  return (
    <div className="rr-search-results-page">
      <div className="rr-container">
        {/* Top Search Modification Bar */}
        <div className="card" style={{ padding: '20px 24px', marginBottom: '32px' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '16px', alignItems: 'flex-end' }}>
            <div className="form-group">
              <label className="form-label">From</label>
              <input
                type="text"
                list="indian-cities"
                className="form-input"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">To</label>
              <input
                type="text"
                list="indian-cities"
                className="form-input"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                min={today}
                className="form-input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" style={{ height: '48px' }}>
                Update Search
              </button>
            </div>
          </form>
          <datalist id="indian-cities">
            {INDIAN_CITIES.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>

        {/* Layout: Sidebar Filter + Results */}
        <div className="rr-results-layout">
          {/* Left Filter Sidebar */}
          <aside className="rr-filter-sidebar">
            <div className="rr-filter-title">
              <span>Filter Buses</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 8px', fontSize: '12px' }}
                onClick={() => {
                  setSelectedType('ALL');
                  setSortBy('PRICE_ASC');
                }}
              >
                Reset
              </button>
            </div>

            {/* Sort Order */}
            <div className="rr-filter-group">
              <div className="rr-filter-group-title">Sort By</div>
              <label className="rr-filter-option">
                <input
                  type="radio"
                  name="sort"
                  checked={sortBy === 'PRICE_ASC'}
                  onChange={() => setSortBy('PRICE_ASC')}
                />
                <span>Price: Low to High</span>
              </label>
              <label className="rr-filter-option">
                <input
                  type="radio"
                  name="sort"
                  checked={sortBy === 'PRICE_DESC'}
                  onChange={() => setSortBy('PRICE_DESC')}
                />
                <span>Price: High to Low</span>
              </label>
              <label className="rr-filter-option">
                <input
                  type="radio"
                  name="sort"
                  checked={sortBy === 'RATING'}
                  onChange={() => setSortBy('RATING')}
                />
                <span>Customer Rating</span>
              </label>
            </div>

            {/* Bus Type Filter */}
            <div className="rr-filter-group">
              <div className="rr-filter-group-title">Bus Type</div>
              <label className="rr-filter-option">
                <input
                  type="radio"
                  name="busType"
                  checked={selectedType === 'ALL'}
                  onChange={() => setSelectedType('ALL')}
                />
                <span>All Buses</span>
              </label>
              <label className="rr-filter-option">
                <input
                  type="radio"
                  name="busType"
                  checked={selectedType === 'AC_SLEEPER'}
                  onChange={() => setSelectedType('AC_SLEEPER')}
                />
                <span>AC Sleeper</span>
              </label>
              <label className="rr-filter-option">
                <input
                  type="radio"
                  name="busType"
                  checked={selectedType === 'AC_SEATER'}
                  onChange={() => setSelectedType('AC_SEATER')}
                />
                <span>AC Seater</span>
              </label>
            </div>

            {/* Safety & Amenities */}
            <div className="rr-filter-group">
              <div className="rr-filter-group-title">Amenities Included</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <span>✓ High-Speed WiFi</span>
                <span>✓ Power Outlets & USB</span>
                <span>✓ Sanitized Blankets</span>
                <span>✓ Live GPS Tracking</span>
              </div>
            </div>
          </aside>

          {/* Right Results Content */}
          <main>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '24px', color: 'var(--primary)' }}>
                  {form.source} ➔ {form.destination}
                </h2>
                <p style={{ fontSize: '14px' }}>
                  {filteredBuses.length} buses found for {new Date(form.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
              <span className="badge badge-success">✓ Verified Operators</span>
            </div>

            {loading ? (
              <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
                <div style={{ fontSize: '24px', marginBottom: '12px' }}>🚍 Searching best buses...</div>
                <p>Retrieving live schedules and seat availability.</p>
              </div>
            ) : error ? (
              <div className="card" style={{ padding: '48px', textAlign: 'center', borderColor: '#FECACA', background: '#FEF2F2' }}>
                <h3 style={{ color: '#DC2626' }}>Invalid Search</h3>
                <p style={{ marginTop: '8px', marginBottom: '20px', color: '#991B1B' }}>
                  {error}
                </p>
                <button
                  onClick={() => navigate('/')}
                  className="btn btn-primary"
                >
                  Back to Home Search
                </button>
              </div>
            ) : filteredBuses.length === 0 ? (
              <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
                <h3>No Buses Found</h3>
                <p style={{ marginTop: '8px', marginBottom: '20px' }}>
                  No buses matched your filter criteria for this date.
                </p>
                <button onClick={() => setSelectedType('ALL')} className="btn btn-primary">
                  View All Available Buses
                </button>
              </div>
            ) : (
              <div>
                {filteredBuses.map((bus) => {
                  const depTimeStr = new Date(bus.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  const arrTimeStr = new Date(bus.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  const pricing = getBusPricing(bus);
                  const isDiscounted = pricing.suggestedFare < pricing.baseFare;
                  const isSurged = pricing.suggestedFare > pricing.baseFare;

                  return (
                    <div key={bus.busId} className="rr-bus-card">
                      {/* Top Bar */}
                      <div className="rr-bus-card-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <span className="rr-bus-operator-name">
                            {bus.operator || `Bus #${bus.busNumber}`}
                          </span>
                          <span className="badge badge-primary" style={{ fontSize: '11px' }}>
                            ★ {bus.rating || '4.8'}
                          </span>
                          <span
                            className="badge"
                            style={{
                              fontSize: '11px',
                              backgroundColor: isDiscounted ? '#DCFCE7' : isSurged ? '#FEF2F2' : '#EFF6FF',
                              color: isDiscounted ? '#166534' : isSurged ? '#DC2626' : '#1D4ED8',
                            }}
                          >
                            {isDiscounted ? '✨ ' : isSurged ? '🔥 ' : '📊 '}
                            {pricing.pricingLabel} • {pricing.occupancyPercent}% Full
                          </span>
                        </div>
                        <span className="rr-bus-type-pill">
                          {bus.busType || 'Volvo AC Multi-Axle Luxury'}
                        </span>
                      </div>

                      {/* Middle Grid */}
                      <div className="rr-bus-card-middle">
                        {/* Departure */}
                        <div className="rr-bus-time-point">
                          <div className="rr-time-val">{depTimeStr}</div>
                          <div className="rr-city-val">{bus.source}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Major Boarding Point</div>
                        </div>

                        {/* Duration Indicator */}
                        <div className="rr-bus-duration">
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                            Direct Route
                          </span>
                          <div className="rr-duration-bar"></div>
                          <span style={{ fontSize: '11px', color: '#94A3B8' }}>On-Time Guarantee</span>
                        </div>

                        {/* Arrival */}
                        <div className="rr-bus-time-point">
                          <div className="rr-time-val">{arrTimeStr}</div>
                          <div className="rr-city-val">{bus.destination}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>City Dropoff Point</div>
                        </div>

                        {/* Fare & CTA */}
                        <div className="rr-bus-fare-col">
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            Suggested Fare ({pricing.demandLevel})
                          </span>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                            {pricing.suggestedFare !== pricing.baseFare && (
                              <span style={{ fontSize: '14px', color: '#94A3B8', textDecoration: 'line-through' }}>
                                ₹{pricing.baseFare}
                              </span>
                            )}
                            <span className="rr-bus-price">₹{pricing.suggestedFare}</span>
                          </div>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {pricing.reason}
                          </span>
                          <span style={{ fontSize: '12px', color: 'var(--success)', fontWeight: 600, marginBottom: '6px' }}>
                            {bus.seatsAvailable} seats left
                          </span>
                          <button
                            onClick={() => navigate(`/booking/${bus.busId}`, { state: { bus } })}
                            className="btn btn-accent btn-sm"
                            style={{ width: '100%' }}
                          >
                            Select Seats →
                          </button>
                        </div>
                      </div>

                      {/* Amenities Pills */}
                      <div style={{ display: 'flex', gap: '16px', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-light)', fontSize: '12px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                        <span>📶 Free WiFi</span>
                        <span>🔌 USB Charging</span>
                        <span>🚰 Mineral Water</span>
                        <span>📍 GPS Tracking</span>
                        <span>🛡️ Insured Travel</span>
                      </div>

                      {/* Route Stops & Highway Halts Preview */}
                      {(() => {
                        const halts = getRouteHalts(bus);
                        const mainHalt = halts[Math.min(1, halts.length - 1)] || halts[0];
                        if (!mainHalt) return null;
                        return (
                          <div className="rr-rest-stop-box" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '20px' }}>🍽️</span>
                                <div>
                                  <div style={{ fontWeight: 700, color: '#78350F' }}>
                                    Main Halt: {mainHalt.location} ({mainHalt.duration})
                                  </div>
                                  <div style={{ fontSize: '12px', color: '#92400E', marginTop: '2px' }}>
                                    Scheduled at {mainHalt.scheduledTime} • {halts.length} highway stops on {bus.source} → {bus.destination}
                                  </div>
                                </div>
                              </div>
                              <div className="rr-rest-stop-amenities">
                                <span className="rr-rest-stop-tag" style={{ background: '#DCFCE7', color: '#166534' }}>
                                  {mainHalt.hygiene}
                                </span>
                                {(mainHalt.amenities || []).map((p, idx) => (
                                  <span key={idx} className="rr-rest-stop-tag">
                                    {p}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px dashed #FCD34D', fontSize: '12px' }}>
                              <span style={{ fontWeight: 700, color: '#78350F' }}>All Stops:</span>
                              {halts.map((h, idx) => (
                                <span key={idx} style={{ background: '#FFF', border: '1px solid #FDE68A', borderRadius: '6px', padding: '2px 8px', color: '#78350F' }}>
                                  {h.location} ({h.scheduledTime})
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
