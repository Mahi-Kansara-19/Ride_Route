import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getBus, createBooking, createPaymentOrder, verifyPayment } from '../../api';
import { getRouteHalts } from '../../utils/routeStops';
import { getBusPricing } from '../../utils/farePricing';

export default function BookingWizard() {
  const { busId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Step state: 1: Seats, 2: Passengers, 3: Payment
  const [step, setStep] = useState(1);
  const [bus, setBus] = useState(location.state?.bus || null);
  const [loading, setLoading] = useState(!bus);

  // Seat Selection State
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [seatError, setSeatError] = useState('');

  // Passengers State: array of { seatNumber, name, age, gender }
  const [passengers, setPassengers] = useState([]);

  // Contact details
  const [contact, setContact] = useState({
    email: 'traveler@example.com',
    phone: '9876543210',
  });

  // Payment mock state
  const [payment, setPayment] = useState({
    cardNumber: '4532 •••• •••• 8892',
    cardHolder: 'RAHUL SHARMA',
    expiry: '12/28',
    cvv: '882',
  });
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  useEffect(() => {
    // Always fetch live bus details from backend so availableSeats / bookedSeats are up-to-date
    getBus(busId)
      .then((data) => {
        setBus(data);
        if (data.availableSeats && Array.isArray(data.availableSeats)) {
          const allSeats = Array.from({ length: data.totalSeats || 28 }, (_, i) => i + 1);
          const bookedFromDb = allSeats.filter((s) => !data.availableSeats.includes(s));
          setBookedSeats(bookedFromDb);
        }
      })
      .catch(() => {
        if (!bus) {
          setBus({
            busId: busId || 'demo-1',
            busNumber: 'RR-108',
            operator: 'RideRoute Royal Express',
            source: 'Ahmedabad',
            destination: 'Mumbai',
            fare: 850,
            totalSeats: 28,
            departureTime: new Date().toISOString(),
          });
        }
      })
      .finally(() => setLoading(false));
  }, [busId]);

  // Dynamic Fare & Occupancy Calculation
  const pricing = getBusPricing(bus);
  const farePerSeat = pricing.suggestedFare;
  const baseFare = selectedSeats.length * farePerSeat;
  const gstTax = Math.round(baseFare * 0.05);
  const totalAmount = baseFare + gstTax;

  // Seat toggle handler
  const toggleSeat = (seatNum) => {
    setSeatError('');
    if (bookedSeats.includes(seatNum)) {
      setSeatError(`Seat #${seatNum} is already booked. Please select another seat.`);
      return;
    }
    if (selectedSeats.includes(seatNum)) {
      setSelectedSeats(selectedSeats.filter((s) => s !== seatNum));
      setPassengers(passengers.filter((p) => p.seatNumber !== seatNum));
    } else {
      if (selectedSeats.length >= 6) {
        alert('You can select a maximum of 6 seats per booking.');
        return;
      }

      const updated = [...selectedSeats, seatNum].sort((a, b) => a - b);
      setSelectedSeats(updated);
      setPassengers([
        ...passengers,
        {
          seatNumber: seatNum,
          name: '',
          age: '',
          gender: 'Male',
        },
      ]);
    }
  };

  // Update passenger details
  const updatePassenger = (seatNum, field, value) => {
    setPassengers((prev) =>
      prev.map((p) => (p.seatNumber === seatNum ? { ...p, [field]: value } : p))
    );
  };

  // Step 2 Proceed
  const handleProceedToPassengers = () => {
    if (selectedSeats.length === 0) {
      alert('Please select at least one seat to continue.');
      return;
    }
    setStep(2);
  };

  // Step 3 Proceed
  const handleProceedToPayment = (e) => {
    e.preventDefault();
    for (const p of passengers) {
      if (!p.name || !p.age) {
        alert(`Please complete passenger details for Seat #${p.seatNumber}`);
        return;
      }
    }
    setStep(3);
  };

  // Step 4 Final Booking Confirmation (Razorpay + fallback)
  const finalizeBooking = async (paymentRef) => {
    const bookingPayload = {
      busId: bus?._id || bus?.busId || 'RR-BUS-01',
      seats: selectedSeats,
      passengers: passengers.map((p) => ({
        name: p.name,
        age: parseInt(p.age, 10),
        gender: p.gender,
      })),
    };

    try {
      const result = await createBooking(bookingPayload.busId, bookingPayload.seats, bookingPayload.passengers);
      const bookingId = result?.booking?._id || result?._id || `RR-${Math.floor(100000 + Math.random() * 900000)}`;
      const confirmedTicket = {
        bookingId,
        transactionId: paymentRef || result?.booking?.transactionId || `TXN-${Date.now().toString(36).toUpperCase()}`,
        bus,
        seats: selectedSeats,
        passengers,
        totalFare: totalAmount,
        contact,
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(`ticket_${bookingId}`, JSON.stringify(confirmedTicket));
      const savedBookings = JSON.parse(localStorage.getItem('my_bookings') || '[]');
      savedBookings.unshift(confirmedTicket);
      localStorage.setItem('my_bookings', JSON.stringify(savedBookings));
      setIsProcessingPayment(false);
      navigate(`/ticket/${bookingId}`, { state: { ticket: confirmedTicket } });
    } catch (err) {
      const status = err?.response?.status;
      const errMsg = err?.response?.data?.error;
      if (status === 401) {
        localStorage.removeItem('token');
        alert('Your session has expired. Please log in again to complete your booking.');
        setIsProcessingPayment(false);
        navigate('/login');
        return;
      }
      if (status === 409 || status === 400) {
        setSeatError(errMsg || 'This seat is already booked. Please select another seat.');
        setSelectedSeats([]);
        setPassengers([]);
        setStep(1);
        getBus(busId).then((data) => {
          setBus(data);
          if (Array.isArray(data.availableSeats)) {
            const allSeats = Array.from({ length: data.totalSeats || 28 }, (_, i) => i + 1);
            setBookedSeats(allSeats.filter((s) => !data.availableSeats.includes(s)));
          }
        }).catch(() => {});
        setIsProcessingPayment(false);
        return;
      }
      alert(errMsg || 'Booking failed. Please ensure you are logged in and try again.');
      setIsProcessingPayment(false);
    }
  };

  const handleCompleteBooking = async () => {
    setIsProcessingPayment(true);
    try {
      const order = await createPaymentOrder(totalAmount);
      if (order?.keyId && window.Razorpay) {
        const options = {
          key: order.keyId,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'RideRoute',
          description: `${bus?.source} to ${bus?.destination} (${selectedSeats.length} seat${selectedSeats.length > 1 ? 's' : ''})`,
          order_id: order.orderId,
          prefill: {
            name: passengers[0]?.name || payment.cardHolder,
            email: contact.email,
            contact: contact.phone,
          },
          theme: { color: '#2864D8' },
          handler: async (response) => {
            try {
              const verified = await verifyPayment(response);
              await finalizeBooking(verified.paymentId || response.razorpay_payment_id);
            } catch (e) {
              alert('Payment verification failed. Please try again.');
              setIsProcessingPayment(false);
            }
          },
          modal: {
            ondismiss: () => setIsProcessingPayment(false),
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }
      await finalizeBooking(order?.orderId);
    } catch (err) {
      await finalizeBooking(`rzp_demo_${Date.now()}`);
    }
  };

  if (loading) {
    return (
      <div className="rr-container" style={{ padding: '80px 0', textAlign: 'center' }}>
        <h2>Loading seat layout...</h2>
      </div>
    );
  }

  // Generate 7 rows of 2x2 layout (28 seats)
  const totalRows = 7;

  return (
    <div style={{ backgroundColor: 'var(--background)', padding: '40px 0 80px', minHeight: 'calc(100vh - 74px)' }}>
      <div className="rr-container">
        {/* Step Indicator Header */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: step >= 1 ? 'var(--secondary)' : 'var(--text-secondary)', fontWeight: 700 }}>
              <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: step >= 1 ? 'var(--secondary)' : '#E2E8F0', color: step >= 1 ? '#fff' : 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>
                1
              </span>
              <span>Seats</span>
            </div>
            <span style={{ width: '40px', height: '2px', background: step >= 2 ? 'var(--secondary)' : '#E2E8F0' }}></span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: step >= 2 ? 'var(--secondary)' : 'var(--text-secondary)', fontWeight: 700 }}>
              <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: step >= 2 ? 'var(--secondary)' : '#E2E8F0', color: step >= 2 ? '#fff' : 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>
                2
              </span>
              <span>Passengers</span>
            </div>
            <span style={{ width: '40px', height: '2px', background: step >= 3 ? 'var(--secondary)' : '#E2E8F0' }}></span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: step >= 3 ? 'var(--secondary)' : 'var(--text-secondary)', fontWeight: 700 }}>
              <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: step >= 3 ? 'var(--secondary)' : '#E2E8F0', color: step >= 3 ? '#fff' : 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>
                3
              </span>
              <span>Payment</span>
            </div>
          </div>
        </div>

        {/* Bus Summary Banner */}
        <div className="card" style={{ padding: '20px 24px', marginBottom: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className="badge badge-primary" style={{ marginBottom: '6px' }}>
              {bus?.operator || 'RideRoute Luxury Express'}
            </span>
            <h3 style={{ fontSize: '20px', color: 'var(--primary)' }}>
              {bus?.source} ➔ {bus?.destination}
            </h3>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Bus No: <strong>{bus?.busNumber}</strong> • Luxury 2+2 AC Seater
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Suggested Fare • <strong>{pricing.pricingLabel}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '8px' }}>
              {pricing.suggestedFare !== pricing.baseFare && (
                <span style={{ fontSize: '14px', color: '#94A3B8', textDecoration: 'line-through' }}>
                  ₹{pricing.baseFare}
                </span>
              )}
              <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent)' }}>₹{farePerSeat} / seat</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              {pricing.reason}
            </div>
          </div>
        </div>

        {/* Main 2-Column Booking Section */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px', alignItems: 'start' }}>
          
          {/* LEFT COLUMN: Changes according to Step 1, 2, or 3 */}
          <div>
            {step === 1 && (
              <div className="card" style={{ padding: '32px' }}>
                <h3 style={{ fontSize: '20px', marginBottom: '8px', color: 'var(--primary)' }}>
                  Select Your Preferred Seat(s)
                </h3>
                <p style={{ fontSize: '14px', marginBottom: '24px' }}>
                  Click on any available green seat. You can select up to 6 seats.
                </p>

                {/* Legend */}
                <div className="rr-seat-legend">
                  <div className="rr-legend-item">
                    <span className="rr-legend-sample available"></span>
                    <span>Available</span>
                  </div>
                  <div className="rr-legend-item">
                    <span className="rr-legend-sample selected"></span>
                    <span>Selected</span>
                  </div>
                  <div className="rr-legend-item">
                    <span className="rr-legend-sample booked"></span>
                    <span>Booked</span>
                  </div>
                </div>

                {seatError && (
                  <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: '13px', fontWeight: 600, textAlign: 'center' }}>
                    ⚠️ {seatError}
                  </div>
                )}

                {/* Bus Cabin Visual Layout */}
                <div className="rr-bus-cabin">
                  {/* Front Row (Driver + Entrance) */}
                  <div className="rr-bus-front-row">
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#94A3B8' }}>ENTRANCE 🚪</span>
                    <div className="rr-steering-wheel">
                      <span>STEERING</span>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="2" x2="12" y2="22" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                      </svg>
                    </div>
                  </div>

                  {/* 2x2 Seating Rows with Central Aisle */}
                  <div className="rr-seat-grid-2x2">
                    {Array.from({ length: totalRows }).map((_, rIdx) => {
                      const s1 = rIdx * 4 + 1;
                      const s2 = rIdx * 4 + 2;
                      const s3 = rIdx * 4 + 3;
                      const s4 = rIdx * 4 + 4;

                      const getSeatClass = (num) => {
                        if (bookedSeats.includes(num)) return 'rr-seat-btn booked';
                        if (selectedSeats.includes(num)) return 'rr-seat-btn selected';
                        return 'rr-seat-btn available';
                      };

                      return (
                        <div key={rIdx} className="rr-seat-row">
                          {/* Left pair (Window + Aisle) */}
                          <div className="rr-seat-pair">
                            <button
                              type="button"
                              className={getSeatClass(s1)}
                              onClick={() => toggleSeat(s1)}
                            >
                              {s1}
                            </button>
                            <button
                              type="button"
                              className={getSeatClass(s2)}
                              onClick={() => toggleSeat(s2)}
                            >
                              {s2}
                            </button>
                          </div>

                          {/* Center Aisle */}
                          <div className="rr-seat-aisle">|</div>

                          {/* Right pair (Aisle + Window) */}
                          <div className="rr-seat-pair">
                            <button
                              type="button"
                              className={getSeatClass(s3)}
                              onClick={() => toggleSeat(s3)}
                            >
                              {s3}
                            </button>
                            <button
                              type="button"
                              className={getSeatClass(s4)}
                              onClick={() => toggleSeat(s4)}
                            >
                              {s4}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <form onSubmit={handleProceedToPayment} className="card" style={{ padding: '32px' }}>
                <h3 style={{ fontSize: '20px', marginBottom: '8px', color: 'var(--primary)' }}>
                  Passenger Information
                </h3>
                <p style={{ fontSize: '14px', marginBottom: '24px' }}>
                  Please enter details matching the government ID of travelers.
                </p>

                {passengers.map((passenger, index) => (
                  <div
                    key={passenger.seatNumber}
                    style={{
                      background: '#F8FAFC',
                      padding: '20px',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '16px',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                      <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--primary)' }}>
                        Passenger {index + 1}
                      </span>
                      <span className="badge badge-primary">Seat #{passenger.seatNumber}</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                      <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Rahul Sharma"
                          value={passenger.name}
                          onChange={(e) => updatePassenger(passenger.seatNumber, 'name', e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Age</label>
                        <input
                          type="number"
                          className="form-input"
                          placeholder="e.g. 28"
                          min="1"
                          max="100"
                          value={passenger.age}
                          onChange={(e) => updatePassenger(passenger.seatNumber, 'age', e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Gender</label>
                        <select
                          className="form-select"
                          value={passenger.gender}
                          onChange={(e) => updatePassenger(passenger.seatNumber, 'gender', e.target.value)}
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Contact Information */}
                <h4 style={{ fontSize: '16px', marginTop: '24px', marginBottom: '12px' }}>
                  Contact Information (For Ticket SMS & Email)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-input"
                      value={contact.email}
                      onChange={(e) => setContact({ ...contact, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={contact.phone}
                      onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setStep(1)} className="btn btn-outline">
                    ← Back to Seats
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Proceed to Payment →
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div className="card" style={{ padding: '32px' }}>
                <h3 style={{ fontSize: '20px', marginBottom: '8px', color: 'var(--primary)' }}>
                  Razorpay Secure Checkout
                </h3>
                <p style={{ fontSize: '14px', marginBottom: '24px' }}>
                  Pay securely via UPI, Credit/Debit Card, NetBanking, or Wallets powered by Razorpay.
                </p>

                {/* Mock Card Preview Graphic */}
                <div
                  style={{
                    background: 'linear-gradient(135deg, #142B4A 0%, #2864D8 100%)',
                    borderRadius: '16px',
                    padding: '24px',
                    color: '#fff',
                    maxWidth: '380px',
                    margin: '0 auto 28px',
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '28px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, letterSpacing: '1px' }}>RIDEROUTE PAY</span>
                    <span style={{ fontSize: '18px', fontWeight: 800 }}>VISA</span>
                  </div>
                  <div style={{ fontSize: '20px', letterSpacing: '2px', fontFamily: 'monospace', marginBottom: '20px' }}>
                    {payment.cardNumber}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <div>
                      <div style={{ color: '#93C5FD', fontSize: '10px' }}>CARDHOLDER</div>
                      <div style={{ fontWeight: 600 }}>{payment.cardHolder}</div>
                    </div>
                    <div>
                      <div style={{ color: '#93C5FD', fontSize: '10px' }}>EXPIRES</div>
                      <div style={{ fontWeight: 600 }}>{payment.expiry}</div>
                    </div>
                  </div>
                </div>

                {/* Payment Fields */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px', marginBottom: '24px' }}>
                  <div className="form-group">
                    <label className="form-label">Card Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={payment.cardNumber}
                      onChange={(e) => setPayment({ ...payment, cardNumber: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name on Card</label>
                    <input
                      type="text"
                      className="form-input"
                      value={payment.cardHolder}
                      onChange={(e) => setPayment({ ...payment, cardHolder: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label className="form-label">Expiry Date</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="MM/YY"
                        value={payment.expiry}
                        onChange={(e) => setPayment({ ...payment, expiry: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">CVV</label>
                      <input
                        type="password"
                        maxLength="3"
                        className="form-input"
                        value={payment.cvv}
                        onChange={(e) => setPayment({ ...payment, cvv: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button type="button" onClick={() => setStep(2)} className="btn btn-outline" disabled={isProcessingPayment}>
                    ← Back to Passengers
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteBooking}
                    className="btn btn-accent btn-lg"
                    disabled={isProcessingPayment}
                  >
                    {isProcessingPayment ? 'Opening Razorpay...' : `Pay ₹${totalAmount} via Razorpay`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Booking Summary Card */}
          <div className="card" style={{ padding: '28px', position: 'sticky', top: '94px' }}>
            <h3 style={{ fontSize: '18px', color: 'var(--primary)', marginBottom: '16px' }}>
              Booking Summary
            </h3>

            <div style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border)', marginBottom: '16px' }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--primary)' }}>
                {bus?.source} ➔ {bus?.destination}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {bus?.operator || 'RideRoute Express'}
              </div>
              <div style={{ marginTop: '10px', background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  <span style={{ color: 'var(--primary)' }}>{pricing.demandLevel}</span>
                  <span style={{ color: 'var(--secondary)' }}>{pricing.occupancyPercent}% Occupied</span>
                </div>
                <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pricing.occupancyPercent}%`,
                      height: '100%',
                      background: pricing.occupancyPercent >= 80 ? '#EF4444' : pricing.occupancyPercent >= 60 ? '#F59E0B' : '#16A36A',
                    }}
                  />
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                  {pricing.pricingLabel} ({pricing.reason})
                </div>
              </div>
            </div>

            {/* Route Stops & Scheduled Halts Timeline */}
            {(() => {
              const halts = getRouteHalts(bus);
              const depStr = bus?.departureTime
                ? new Date(bus.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '--:--';
              const arrStr = bus?.arrivalTime
                ? new Date(bus.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '--:--';
              return (
                <div style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border)', marginBottom: '16px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Route Stops & Halts</span>
                    <span className="badge badge-primary" style={{ fontSize: '10px', padding: '2px 8px' }}>
                      {halts.length} Halts
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '2px solid var(--border)', marginLeft: '6px', paddingLeft: '14px' }}>
                    <div style={{ fontSize: '12px' }}>
                      <strong style={{ color: 'var(--primary)' }}>{bus?.source} (Departure)</strong>
                      <span style={{ color: 'var(--text-secondary)', marginLeft: '6px' }}>{depStr}</span>
                    </div>
                    {halts.map((halt, idx) => (
                      <div key={idx} style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '8px', padding: '8px 10px', fontSize: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#78350F' }}>
                          <span>🍽️ {halt.location}</span>
                          <span>{halt.scheduledTime}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#92400E', marginTop: '2px' }}>
                          {halt.duration} • {halt.hygiene}
                        </div>
                        {Array.isArray(halt.amenities) && halt.amenities.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                            {halt.amenities.map((a, i) => (
                              <span key={i} className="rr-rest-stop-tag" style={{ fontSize: '10px' }}>{a}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <div style={{ fontSize: '12px' }}>
                      <strong style={{ color: 'var(--success)' }}>{bus?.destination} (Arrival)</strong>
                      <span style={{ color: 'var(--text-secondary)', marginLeft: '6px' }}>{arrStr}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Selected Seats List */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Selected Seats:
              </div>
              {selectedSeats.length === 0 ? (
                <span style={{ fontSize: '13px', color: '#94A3B8', fontStyle: 'italic' }}>
                  No seats selected yet.
                </span>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selectedSeats.map((s) => (
                    <span key={s} className="badge badge-primary">
                      Seat #{s}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Base Fare ({selectedSeats.length} seats)</span>
                <span>₹{baseFare}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>GST & Service Tax (5%)</span>
                <span>₹{gstTax}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 800, color: 'var(--primary)', borderTop: '1.5px solid var(--border)', paddingTop: '10px', marginTop: '6px' }}>
                <span>Total Amount</span>
                <span style={{ color: 'var(--accent)' }}>₹{totalAmount}</span>
              </div>
            </div>

            {/* Proceed CTA button in Step 1 */}
            {step === 1 && (
              <button
                type="button"
                onClick={handleProceedToPassengers}
                disabled={selectedSeats.length === 0}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                Proceed to Passenger Details →
              </button>
            )}

            <div style={{ marginTop: '16px', fontSize: '12px', color: '#64748B', textAlign: 'center' }}>
              🔒 100% Secure Checkout with Instant E-Ticket Delivery
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
