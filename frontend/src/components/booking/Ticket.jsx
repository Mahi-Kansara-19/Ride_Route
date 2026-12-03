import { useState, useEffect } from 'react';
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { getBooking } from '../../api';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';

export default function Ticket() {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(location.state?.ticket || null);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(bookingId || '');

    if (token && isObjectId) {
      getBooking(bookingId)
        .then((serverBooking) => {
          setTicket((prev) => ({
            ...prev,
            ...serverBooking,
            bookingId: serverBooking._id || bookingId,
          }));
        })
        .catch(() => {
          // Keep existing state or fall back to localStorage below
        });
    }

    if (!ticket) {
      // Look up in localStorage
      const cached = localStorage.getItem(`ticket_${bookingId}`);
      if (cached) {
        setTicket(JSON.parse(cached));
      } else {
        // Fallback demonstration ticket
        setTicket({
          bookingId: bookingId || 'RR-928174',
          transactionId: 'TXN-82736192',
          bus: {
            busNumber: 'RR-108',
            operator: 'RideRoute Royal Express',
            source: 'Ahmedabad',
            destination: 'Mumbai',
            departureTime: new Date().toISOString(),
          },
          seats: [7, 8],
          passengers: [
            { seatNumber: 7, name: 'Rahul Sharma', age: 28, gender: 'Male' },
            { seatNumber: 8, name: 'Priya Sharma', age: 26, gender: 'Female' },
          ],
          totalFare: 1785,
          contact: { email: 'traveler@example.com', phone: '9876543210' },
          createdAt: new Date().toISOString(),
        });
      }
    }
  }, [bookingId]);

  const buildTicketPdf = () => {
    const doc = new jsPDF();
    const busInfo = ticket?.bus || {};
    const dep = busInfo.departureTime ? new Date(busInfo.departureTime) : new Date();

    doc.setFillColor(20, 43, 74);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('RideRoute - Official Boarding Pass', 14, 16);
    doc.setFontSize(11);
    doc.text(`Booking ID: #${ticket.bookingId}   |   Status: CONFIRMED`, 14, 26);

    doc.setTextColor(23, 32, 51);
    doc.setFontSize(13);
    doc.text(`${busInfo.source || 'Origin'}  ->  ${busInfo.destination || 'Destination'}`, 14, 48);

    doc.setFontSize(11);
    doc.text(`Operator: ${busInfo.operator || 'RideRoute Luxury Fleet'} (${busInfo.busNumber || 'RR-101'})`, 14, 58);
    doc.text(`Departure: ${dep.toLocaleDateString('en-IN')} at ${dep.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, 14, 66);
    doc.text(`Seats: ${ticket.seats?.join(', ')}`, 14, 74);
    doc.text(`Total Paid: Rs. ${ticket.totalFare}`, 14, 82);
    doc.text(`Transaction ID: ${ticket.transactionId}`, 14, 90);

    doc.setFontSize(12);
    doc.text('Passenger Manifest:', 14, 106);
    let y = 115;
    (ticket.passengers || []).forEach((p, idx) => {
      doc.setFontSize(10);
      doc.text(`${idx + 1}. ${p.name} | Age: ${p.age} | Gender: ${p.gender} | Seat #${p.seatNumber}`, 16, y);
      y += 8;
    });

    const fileName = `RideRoute_Ticket_${ticket.bookingId}.pdf`;
    return { doc, fileName };
  };

  const handlePrint = () => {
    const { doc, fileName } = buildTicketPdf();
    doc.save(fileName);
  };

  const handleSendToWhatsApp = async () => {
    const { doc, fileName } = buildTicketPdf();
    const pdfBlob = doc.output('blob');
    const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

    // On supported browsers/devices, share the actual PDF file directly to WhatsApp
    if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
      try {
        await navigator.share({
          files: [pdfFile],
          title: `RideRoute Ticket #${ticket.bookingId}`,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    // Fallback: download the real PDF file and open WhatsApp chat to attach it
    doc.save(fileName);
    const rawPhone = String(ticket?.contact?.phone || '').replace(/\D/g, '');
    const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const waUrl = waPhone ? `https://wa.me/${waPhone}` : 'https://wa.me/';
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  if (!ticket) {
    return (
      <div className="rr-container" style={{ padding: '80px 0', textAlign: 'center' }}>
        <h2>Loading your digital ticket...</h2>
      </div>
    );
  }

  const bus = ticket.bus || {};
  const depDate = bus.departureTime ? new Date(bus.departureTime) : new Date();
  const ticketStatus = (ticket.status || 'CONFIRMED').toUpperCase();
  const ticketPaymentStatus = (
    ticket.paymentStatus || (ticketStatus === 'CONFIRMED' ? 'successful' : 'pending')
  ).toLowerCase();
  const isUnpaid =
    ticketStatus === 'PENDING' ||
    ticketStatus === 'FAILED' ||
    ticketPaymentStatus === 'pending' ||
    ticketPaymentStatus === 'failed';
  const displayBookingId = ticket.bookingId || ticket._id || bookingId;

  const handleRetryFromTicket = async () => {
    const targetId = ticket._id || ticket.bookingId || bookingId;
    if (!targetId) return;
    setRetryingPayment(true);
    setPaymentFeedback('');

    await openRazorpayCheckout({
      bookingId: targetId,
      bus,
      prefill: {
        name: ticket.passengers?.[0]?.name || '',
        email: ticket.contact?.email || '',
        contact: ticket.contact?.phone || '',
      },
      onVerifying: () => setPaymentFeedback('Verifying payment with server...'),
      onSuccess: (verificationResult) => {
        const updated = {
          ...ticket,
          ...(verificationResult?.booking || {}),
          bookingId: targetId,
          status: 'CONFIRMED',
          paymentStatus: 'successful',
          razorpayPaymentId: verificationResult?.paymentId,
          transactionId: verificationResult?.paymentId,
        };
        setTicket(updated);
        localStorage.setItem(`ticket_${targetId}`, JSON.stringify(updated));
        setRetryingPayment(false);
        setPaymentFeedback('');
      },
      onFailure: (msg) => {
        setRetryingPayment(false);
        setPaymentFeedback(msg || 'Payment failed. Please try again.');
      },
      onDismiss: () => {
        setRetryingPayment(false);
        setPaymentFeedback('Payment window closed before completion.');
      },
    });
  };

  return (
    <div style={{ backgroundColor: 'var(--background)', padding: '50px 0 90px', minHeight: 'calc(100vh - 74px)' }}>
      <div className="rr-container">
        {/* Status Alert Banner */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: isUnpaid ? '#FEF3C7' : '#E8F5E9',
              color: isUnpaid ? '#B45309' : 'var(--success)',
              fontSize: '32px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: isUnpaid ? '0 4px 14px rgba(180, 83, 9, 0.2)' : '0 4px 14px rgba(22, 163, 106, 0.25)',
            }}
          >
            {isUnpaid ? '⏳' : '✓'}
          </div>
          <h1 style={{ fontSize: '32px', color: 'var(--primary)', marginBottom: '8px' }}>
            {ticketStatus === 'FAILED'
              ? 'Payment Failed'
              : isUnpaid
                ? 'Payment Pending'
                : ticketStatus === 'CANCELLED'
                  ? 'Booking Cancelled'
                  : 'Booking Confirmed!'}
          </h1>
          <p style={{ fontSize: '16px', maxWidth: '560px', margin: '0 auto' }}>
            {isUnpaid
              ? 'Your seats are temporarily reserved, but payment has not been verified yet. Complete payment to confirm your boarding pass.'
              : 'Your bus reservation is secured. An SMS and email confirmation have been dispatched with your e-ticket details.'}
          </p>
          {paymentFeedback && (
            <p style={{ marginTop: '12px', color: '#B91C1C', fontWeight: 600, fontSize: '14px' }}>
              {paymentFeedback}
            </p>
          )}
          {isUnpaid && ticketStatus !== 'CANCELLED' && (
            <div style={{ marginTop: '18px' }}>
              <button
                type="button"
                onClick={handleRetryFromTicket}
                className="btn btn-accent btn-lg"
                disabled={retryingPayment}
              >
                {retryingPayment ? 'Opening Razorpay...' : `Retry Payment — ₹${ticket.totalFare}`}
              </button>
            </div>
          )}
        </div>

        {/* Boarding Pass Style Digital Ticket Card */}
        <div className="rr-ticket-card">
          {/* Ticket Header */}
          <div className="rr-ticket-header">
            <div>
              <div style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.9 }}>
                Official Boarding Pass
              </div>
              <h2 style={{ color: '#fff', fontSize: '24px', margin: '4px 0' }}>
                {bus.operator || 'RideRoute Luxury Fleet'}
              </h2>
              <div style={{ fontSize: '13px', opacity: 0.85 }}>
                Bus Number: <strong>{bus.busNumber || 'RR-108'}</strong>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span
                className="badge badge-success"
                style={{
                  backgroundColor: '#ffffff',
                  color: isUnpaid ? '#B45309' : ticketStatus === 'CANCELLED' ? '#B91C1C' : 'var(--success)',
                }}
              >
                {ticketStatus}
              </span>
              <div style={{ fontSize: '12px', marginTop: '6px', opacity: 0.9 }}>
                ID: <strong>{displayBookingId}</strong>
              </div>
            </div>
          </div>

          {/* Ticket Body: Route & Time Details */}
          <div className="rr-ticket-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '20px', alignItems: 'center', marginBottom: '28px', textAlign: 'center' }}>
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Origin</span>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--primary)' }}>{bus.source || 'Ahmedabad'}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Boarding Terminal</div>
              </div>

              <div style={{ fontSize: '24px', color: 'var(--secondary)' }}>➔</div>

              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Destination</span>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--primary)' }}>{bus.destination || 'Mumbai'}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>City Dropoff Point</div>
              </div>
            </div>

            {/* Travel Date & Seats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', background: '#F8FAFC', padding: '16px', borderRadius: '12px', marginBottom: '24px', border: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Travel Date</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--primary)' }}>
                  {depDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Departure Time</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--primary)' }}>
                  {depDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Seats Booked</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--secondary)' }}>
                  {ticket.seats?.join(', ')}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total Paid</div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent)' }}>
                  ₹{ticket.totalFare}
                </div>
              </div>
            </div>

            {/* Passenger Table */}
            <h4 style={{ fontSize: '15px', marginBottom: '12px', color: 'var(--primary)' }}>
              Passenger Manifest
            </h4>
            <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', marginBottom: '28px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                <thead style={{ background: '#F1F5F9', borderBottom: '1px solid var(--border)' }}>
                  <tr>
                    <th style={{ padding: '10px 16px' }}>Seat</th>
                    <th style={{ padding: '10px 16px' }}>Passenger Name</th>
                    <th style={{ padding: '10px 16px' }}>Age</th>
                    <th style={{ padding: '10px 16px' }}>Gender</th>
                  </tr>
                </thead>
                <tbody>
                  {ticket.passengers?.map((p, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '10px 16px', fontWeight: 700, color: 'var(--secondary)' }}>
                        #{p.seatNumber}
                      </td>
                      <td style={{ padding: '10px 16px', fontWeight: 600 }}>{p.name}</td>
                      <td style={{ padding: '10px 16px' }}>{p.age}</td>
                      <td style={{ padding: '10px 16px' }}>{p.gender}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Perforated Notches Divider */}
            <div className="rr-ticket-notches">
              <div className="rr-notch-left"></div>
              <div className="rr-ticket-divider"></div>
              <div className="rr-notch-right"></div>
            </div>

            {/* QR Code & Barcode Verification Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Transaction Reference:</div>
                <div style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)' }}>
                  {ticket.razorpayPaymentId || ticket.transactionId}
                  {ticket.paymentMethod ? ` (${String(ticket.paymentMethod).toUpperCase()})` : ''}
                </div>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '4px' }}>
                  Please present this digital pass along with a valid ID during boarding.
                </div>
              </div>

              {/* Simulated QR Code Graphic */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    border: '2px solid var(--primary)',
                    borderRadius: '8px',
                    padding: '4px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '2px',
                    background: '#fff',
                  }}
                  title="Official Gate Scan QR"
                >
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#fff' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#fff' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#fff' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#fff' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#fff' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                  <div style={{ background: '#fff' }}></div>
                  <div style={{ background: '#142B4A' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons: Print/Download, WhatsApp Simulator & My Bookings */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '36px', flexWrap: 'wrap' }}>
          <button onClick={handlePrint} className="btn btn-navy btn-lg">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Download / Print Ticket (PDF)
          </button>

          {/* Direct WhatsApp Ticket & PDF Share */}
          <button
            onClick={handleSendToWhatsApp}
            className="btn btn-lg"
            style={{
              backgroundColor: '#25D366',
              color: '#ffffff',
              boxShadow: '0 4px 14px rgba(37, 211, 102, 0.4)',
            }}
          >
            💬 Send Ticket & PDF to WhatsApp
          </button>

          <Link to="/dashboard" className="btn btn-outline btn-lg">
            Go to My Bookings
          </Link>
        </div>

        {/* WhatsApp Phone Mockup Modal */}
        {showWhatsappModal && (
          <div className="rr-modal-overlay" onClick={() => setShowWhatsappModal(false)}>
            <div className="rr-whatsapp-phone-mockup" onClick={(e) => e.stopPropagation()}>
              {/* WhatsApp App Header */}
              <div className="rr-whatsapp-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#128C7E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                    RR
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      RideRoute Official
                      <span style={{ color: '#25D366', fontSize: '13px' }}>✔</span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#8696a0' }}>Verified Business • Online</div>
                  </div>
                </div>

                <button
                  onClick={() => setShowWhatsappModal(false)}
                  style={{ background: 'none', border: 'none', color: '#8696a0', fontSize: '20px', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              {/* Chat Conversation Body */}
              <div className="rr-whatsapp-body">
                <div style={{ alignSelf: 'center', background: '#182229', color: '#8696a0', padding: '4px 12px', borderRadius: '8px', fontSize: '11px', margin: '4px 0' }}>
                  TODAY
                </div>

                <div className="rr-whatsapp-bubble">
                  <div style={{ fontWeight: 'bold', marginBottom: '6px', color: '#25D366', fontSize: '14px' }}>
                    🎉 Booking Confirmed!
                  </div>
                  <p style={{ margin: '0 0 8px 0' }}>
                    Hi <strong>{ticket.passengers?.[0]?.name || 'Passenger'}</strong>, here is your digital boarding pass for <strong>{bus.source} ➔ {bus.destination}</strong>.
                  </p>
                  
                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px', marginBottom: '10px', fontSize: '12px' }}>
                    <div>🚌 <strong>Bus:</strong> {bus.operator || 'RideRoute Luxury Express'} ({bus.busNumber || 'RR-108'})</div>
                    <div>💺 <strong>Seat(s):</strong> {ticket.seats?.join(', ')}</div>
                    <div>📅 <strong>Departure:</strong> {depDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, {depDate.toLocaleDateString()}</div>
                    <div>📍 <strong>Boarding:</strong> Major Highway Terminal (Gate 2)</div>
                    <div>👨‍✈️ <strong>Driver:</strong> Rajesh Kumar (+91 98250 12345)</div>
                    <div>🎫 <strong>Booking ID:</strong> #{ticket.bookingId}</div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: '6px', marginBottom: '8px' }}>
                    <span>📄</span>
                    <div style={{ flex: 1, fontSize: '11px' }}>
                      <div style={{ fontWeight: 600 }}>E-Ticket_{ticket.bookingId}.pdf</div>
                      <div style={{ color: '#8696a0' }}>240 KB • Document</div>
                    </div>
                    <button
                      onClick={handlePrint}
                      style={{ background: '#25D366', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      View
                    </button>
                  </div>

                  <div style={{ fontSize: '11px', color: '#8696a0', fontStyle: 'italic' }}>
                    Track live bus location: <span style={{ color: '#53bdeb', textDecoration: 'underline' }}>rideroute.com/track/{ticket.bookingId}</span>
                  </div>

                  <div className="rr-whatsapp-bubble-time">
                    <span>Just now</span>
                    <span className="ticks">✓✓</span>
                  </div>
                </div>
              </div>

              {/* Bottom Simulator Bar */}
              <div style={{ background: '#202c33', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#8696a0', fontSize: '12px' }}>
                  {copied ? '✓ Copied to clipboard!' : 'Simulated WhatsApp Delivery'}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`RideRoute Ticket Confirmed!\nBus: ${bus.operator} (${bus.busNumber})\nRoute: ${bus.source} to ${bus.destination}\nSeats: ${ticket.seats?.join(', ')}\nBooking ID: ${ticket.bookingId}`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2500);
                  }}
                  className="btn btn-sm"
                  style={{ background: '#128C7E', color: '#fff', fontSize: '12px', padding: '6px 14px' }}
                >
                  {copied ? 'Copied!' : 'Copy Summary'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
