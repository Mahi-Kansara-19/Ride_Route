import {
  createPaymentOrder,
  verifyPayment,
  reportPaymentFailure,
} from '../api';

export function ensureRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout({
  bookingId,
  bus,
  prefill = {},
  onOrderCreated,
  onVerifying,
  onSuccess,
  onFailure,
  onDismiss,
}) {
  const scriptReady = await ensureRazorpayScript();
  if (!scriptReady || !window.Razorpay) {
    onFailure?.('Unable to load Razorpay Checkout SDK. Please check your connection and try again.');
    return;
  }

  let order;
  try {
    order = await createPaymentOrder(bookingId);
    onOrderCreated?.(order);
  } catch (err) {
    const message = err?.response?.data?.error || 'Could not initiate payment order. Please try again.';
    onFailure?.(message, err);
    return;
  }

  if (!order?.keyId || !order?.orderId) {
    onFailure?.('Invalid payment order response from server.');
    return;
  }

  let paymentCompleted = false;
  let paymentFailed = false;

  const options = {
    key: order.keyId,
    amount: order.amount,
    currency: order.currency || 'INR',
    name: 'RideRoute',
    description: bus?.source && bus?.destination
      ? `${bus.source} to ${bus.destination}`
      : 'RideRoute Bus Ticket Booking',
    order_id: order.orderId,
    prefill: {
      name: prefill.name || '',
      email: prefill.email || '',
      contact: prefill.contact || '',
    },
    notes: {
      bookingId: String(bookingId),
    },
    theme: { color: '#2864D8' },
    handler: async (response) => {
      paymentCompleted = true;
      onVerifying?.();
      try {
        const result = await verifyPayment({
          bookingId,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
        onSuccess?.(result);
      } catch (verifyErr) {
        const msg =
          verifyErr?.response?.data?.error ||
          'Payment verification failed on the server. Please retry or check your booking status.';
        onFailure?.(msg, verifyErr);
      }
    },
    modal: {
      ondismiss: () => {
        if (!paymentCompleted && !paymentFailed) {
          onDismiss?.();
        }
      },
    },
  };

  const rzp = new window.Razorpay(options);

  rzp.on('payment.failed', async (failResponse) => {
    paymentFailed = true;
    const reason =
      failResponse?.error?.description ||
      failResponse?.error?.reason ||
      'Payment could not be completed. Please try again.';
    try {
      await reportPaymentFailure({
        bookingId,
        razorpay_order_id: order.orderId,
        razorpay_payment_id: failResponse?.error?.metadata?.payment_id,
        reason,
      });
    } catch {
      // Best-effort status sync; webhook or retry handles reconciliation
    }
    onFailure?.(reason, failResponse);
  });

  rzp.open();
}
