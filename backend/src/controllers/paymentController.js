const crypto = require('crypto');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const razorpayConfig = require('../config/razorpay');

function verifyHmacSignature(payload, signature, secret) {
  if (!secret || !signature || typeof signature !== 'string') return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

// POST /api/payments/create-order
async function createOrder(req, res, next) {
  try {
    const { bookingId } = req.body;
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Valid bookingId is required' });
    }

    const booking = await Booking.findById(bookingId).populate('bus');
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (String(booking.user) !== String(req.userId)) {
      return res.status(403).json({ error: 'Not authorized to pay for this booking' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot pay for a cancelled booking' });
    }

    const isLegacyPaid = booking.status === 'CONFIRMED' && !booking.paymentStatus;
    if (booking.paymentStatus === 'successful' || isLegacyPaid) {
      return res.status(409).json({ error: 'Payment has already been completed for this booking' });
    }

    if (!booking.bus || !Array.isArray(booking.seats) || booking.seats.length === 0) {
      return res.status(400).json({ error: 'Booking is missing bus or seat details' });
    }

    // Always calculate payable amount from trusted backend booking data (ignore any frontend amount)
    const payableAmount = Number(booking.totalFare);
    if (!Number.isFinite(payableAmount) || payableAmount <= 0) {
      return res.status(400).json({ error: 'Invalid booking fare amount' });
    }

    const client = razorpayConfig.getRazorpayClient();
    if (!client) {
      return res.status(503).json({ error: 'Razorpay is not configured on the server' });
    }

    const amountInPaise = Math.round(payableAmount * 100);
    const currency = 'INR';

    const order = await client.orders.create({
      amount: amountInPaise,
      currency,
      receipt: `rr_${String(booking._id).slice(-12)}_${Date.now()}`,
      notes: {
        bookingId: String(booking._id),
        userId: String(req.userId),
      },
    });

    booking.razorpayOrderId = order.id;
    booking.paymentAmount = payableAmount;
    booking.paymentCurrency = currency;
    booking.paymentStatus = 'pending';
    booking.status = 'PENDING';
    booking.paymentFailureReason = undefined;
    await booking.save();

    console.log('[Razorpay] Order created', {
      bookingId: String(booking._id),
      orderId: order.id,
      amountInPaise: order.amount,
      currency: order.currency,
    });

    res.json({
      bookingId: booking._id,
      orderId: order.id,
      amount: order.amount,
      amountInRupees: payableAmount,
      currency: order.currency || currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('[Razorpay] Order creation error:', err?.error?.description || err?.message || 'Unknown error');
    next(err);
  }
}

// POST /api/payments/verify
async function verifyPayment(req, res, next) {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Valid bookingId is required', verified: false });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification fields', verified: false });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found', verified: false });
    }

    if (String(booking.user) !== String(req.userId)) {
      return res.status(403).json({ error: 'Not authorized to verify payment for this booking', verified: false });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot verify payment for a cancelled booking', verified: false });
    }

    const isLegacyPaid = booking.status === 'CONFIRMED' && !booking.paymentStatus;
    if (booking.paymentStatus === 'successful' || isLegacyPaid) {
      return res.status(409).json({
        error: 'Payment has already been verified for this booking',
        alreadyVerified: true,
        verified: true,
      });
    }

    const existingWithPayment = await Booking.findOne({
      razorpayPaymentId: razorpay_payment_id,
      _id: { $ne: booking._id },
    });
    if (existingWithPayment) {
      return res.status(409).json({ error: 'Duplicate payment ID detected', verified: false });
    }

    if (!booking.razorpayOrderId || booking.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ error: 'Order ID does not match this booking', verified: false });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const client = razorpayConfig.getRazorpayClient();
    if (!keySecret || !client) {
      return res.status(503).json({ error: 'Razorpay is not configured on the server', verified: false });
    }

    const isSignatureValid = verifyHmacSignature(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpay_signature,
      keySecret
    );

    if (!isSignatureValid) {
      booking.paymentStatus = 'failed';
      booking.status = 'FAILED';
      booking.paymentFailureReason = 'Invalid payment signature';
      booking.paymentTimestamp = new Date();
      await booking.save();

      console.warn('[Razorpay] Invalid payment signature', {
        bookingId: String(booking._id),
        orderId: razorpay_order_id,
      });
      return res.status(400).json({ error: 'Invalid payment signature', verified: false });
    }

    // Fetch payment from Razorpay to verify amount, currency, order, and status
    const paymentDetails = await client.payments.fetch(razorpay_payment_id);
    const expectedAmountInPaise = Math.round(Number(booking.totalFare) * 100);
    const actualAmountInPaise = Number(paymentDetails.amount);
    const actualCurrency = paymentDetails.currency;

    if (
      paymentDetails.order_id !== razorpay_order_id ||
      actualAmountInPaise !== expectedAmountInPaise ||
      actualCurrency !== 'INR' ||
      paymentDetails.status === 'failed'
    ) {
      booking.paymentStatus = 'failed';
      booking.status = 'FAILED';
      booking.paymentFailureReason = 'Payment details mismatch or failed payment';
      booking.paymentTimestamp = new Date();
      await booking.save();

      console.warn('[Razorpay] Payment verification mismatch', {
        bookingId: String(booking._id),
        expectedAmountInPaise,
        actualAmountInPaise,
        actualCurrency,
        status: paymentDetails.status,
      });
      return res.status(400).json({ error: 'Payment amount, currency, or status validation failed', verified: false });
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        user: req.userId,
        razorpayOrderId: razorpay_order_id,
        status: { $ne: 'CANCELLED' },
        paymentStatus: { $ne: 'successful' },
      },
      {
        $set: {
          status: 'CONFIRMED',
          paymentStatus: 'successful',
          razorpayPaymentId: razorpay_payment_id,
          transactionId: razorpay_payment_id,
          paymentAmount: Number(booking.totalFare),
          paymentCurrency: actualCurrency || 'INR',
          paymentMethod: paymentDetails.method || undefined,
          paymentTimestamp: paymentDetails.created_at
            ? new Date(paymentDetails.created_at * 1000)
            : new Date(),
          paymentFailureReason: undefined,
        },
      },
      { new: true }
    ).populate('bus', '-availableSeats -__v');

    if (!updatedBooking) {
      return res.status(409).json({
        error: 'Payment has already been processed for this booking',
        alreadyVerified: true,
        verified: true,
      });
    }

    console.log('[Razorpay] Payment verified', {
      bookingId: String(updatedBooking._id),
      paymentId: razorpay_payment_id,
      method: updatedBooking.paymentMethod,
    });

    res.json({
      verified: true,
      paymentId: razorpay_payment_id,
      booking: updatedBooking,
    });
  } catch (err) {
    console.error('[Razorpay] Verification error:', err?.error?.description || err?.message || 'Unknown error');
    next(err);
  }
}

// POST /api/payments/failure
async function recordPaymentFailure(req, res, next) {
  try {
    const { bookingId, razorpay_order_id, razorpay_payment_id, reason } = req.body;
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Valid bookingId is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (String(booking.user) !== String(req.userId)) {
      return res.status(403).json({ error: 'Not authorized to update this booking' });
    }

    if (booking.paymentStatus === 'successful' || booking.status === 'CANCELLED') {
      return res.json({ updated: false, booking });
    }

    if (razorpay_order_id && booking.razorpayOrderId && razorpay_order_id !== booking.razorpayOrderId) {
      return res.json({ updated: false, ignored: 'stale_order' });
    }

    booking.paymentStatus = 'failed';
    booking.status = 'FAILED';
    if (razorpay_payment_id) booking.razorpayPaymentId = razorpay_payment_id;
    booking.paymentFailureReason = reason || 'Payment failed';
    booking.paymentTimestamp = new Date();
    await booking.save();

    console.log('[Razorpay] Recorded client payment failure', {
      bookingId: String(booking._id),
      orderId: booking.razorpayOrderId,
    });

    res.json({ updated: true, booking });
  } catch (err) {
    console.error('[Razorpay] Failure recording error:', err.message);
    next(err);
  }
}

// POST /api/payments/webhook (expects raw Buffer body)
async function handleWebhook(req, res) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('[Razorpay Webhook] RAZORPAY_WEBHOOK_SECRET is not configured');
      return res.status(500).json({ error: 'Webhook secret not configured' });
    }

    const signature = req.headers['x-razorpay-signature'];
    if (!Buffer.isBuffer(req.body) || !signature) {
      return res.status(400).json({ error: 'Missing raw webhook body or signature' });
    }

    const isValid = verifyHmacSignature(req.body, signature, webhookSecret);
    if (!isValid) {
      console.warn('[Razorpay Webhook] Invalid signature rejected');
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    let payload;
    try {
      payload = JSON.parse(req.body.toString('utf8'));
    } catch (parseErr) {
      return res.status(400).json({ error: 'Invalid JSON webhook payload' });
    }

    const event = payload.event;
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const orderId = paymentEntity?.order_id || orderEntity?.id;
    const noteBookingId = paymentEntity?.notes?.bookingId || orderEntity?.notes?.bookingId;

    const supportedEvents = ['payment.captured', 'payment.failed', 'order.paid'];
    if (!supportedEvents.includes(event)) {
      return res.status(200).json({ received: true, ignored: event });
    }

    let booking = null;
    if (orderId) {
      booking = await Booking.findOne({ razorpayOrderId: orderId });
    }
    if (!booking && noteBookingId && mongoose.Types.ObjectId.isValid(noteBookingId)) {
      booking = await Booking.findById(noteBookingId);
    }

    if (!booking) {
      console.log('[Razorpay Webhook] No matching booking found', { event, orderId });
      return res.status(200).json({ received: true, ignored: 'booking_not_found' });
    }

    const eventId = req.headers['x-razorpay-event-id'];
    const entityId = paymentEntity?.id || orderEntity?.id || '';
    const dedupKey = eventId || `${event}:${entityId}`;

    if (dedupKey && Array.isArray(booking.processedWebhookEvents) && booking.processedWebhookEvents.includes(dedupKey)) {
      return res.status(200).json({ received: true, duplicate: true });
    }

    if (event === 'payment.captured' || event === 'order.paid') {
      const expectedPaise = Math.round(Number(booking.totalFare) * 100);
      const actualPaise = Number(paymentEntity?.amount ?? orderEntity?.amount_paid ?? orderEntity?.amount);
      const actualCurrency = paymentEntity?.currency || orderEntity?.currency;

      if (actualPaise !== expectedPaise || actualCurrency !== 'INR') {
        await Booking.updateOne(
          { _id: booking._id },
          { $addToSet: { processedWebhookEvents: dedupKey } }
        );
        console.warn('[Razorpay Webhook] Amount or currency mismatch', {
          bookingId: String(booking._id),
          expectedPaise,
          actualPaise,
          actualCurrency,
        });
        return res.status(400).json({ error: 'Payment amount or currency mismatch' });
      }

      if (booking.status === 'CANCELLED') {
        await Booking.updateOne(
          { _id: booking._id },
          { $addToSet: { processedWebhookEvents: dedupKey } }
        );
        return res.status(200).json({ received: true, ignored: 'booking_cancelled' });
      }

      if (booking.paymentStatus === 'successful') {
        await Booking.updateOne(
          { _id: booking._id },
          { $addToSet: { processedWebhookEvents: dedupKey } }
        );
        return res.status(200).json({ received: true, duplicate: true });
      }

      const updateFields = {
        status: 'CONFIRMED',
        paymentStatus: 'successful',
        razorpayOrderId: orderId || booking.razorpayOrderId,
        paymentAmount: Number(booking.totalFare),
        paymentCurrency: actualCurrency || 'INR',
        paymentTimestamp: paymentEntity?.created_at
          ? new Date(paymentEntity.created_at * 1000)
          : new Date(),
        paymentFailureReason: undefined,
      };
      if (paymentEntity?.id) {
        updateFields.razorpayPaymentId = paymentEntity.id;
        updateFields.transactionId = paymentEntity.id;
      }
      if (paymentEntity?.method) {
        updateFields.paymentMethod = paymentEntity.method;
      }

      await Booking.findOneAndUpdate(
        { _id: booking._id, status: { $ne: 'CANCELLED' }, paymentStatus: { $ne: 'successful' } },
        {
          $set: updateFields,
          $addToSet: { processedWebhookEvents: dedupKey },
        }
      );

      console.log('[Razorpay Webhook] Booking marked paid', {
        bookingId: String(booking._id),
        event,
        paymentId: paymentEntity?.id,
      });
      return res.status(200).json({ received: true, status: 'confirmed' });
    }

    if (event === 'payment.failed') {
      if (booking.paymentStatus === 'successful' || booking.status === 'CANCELLED') {
        await Booking.updateOne(
          { _id: booking._id },
          { $addToSet: { processedWebhookEvents: dedupKey } }
        );
        return res.status(200).json({ received: true, ignored: 'already_finalized' });
      }

      if (orderId && booking.razorpayOrderId && orderId !== booking.razorpayOrderId) {
        await Booking.updateOne(
          { _id: booking._id },
          { $addToSet: { processedWebhookEvents: dedupKey } }
        );
        return res.status(200).json({ received: true, ignored: 'stale_order' });
      }

      const failFields = {
        status: 'FAILED',
        paymentStatus: 'failed',
        paymentTimestamp: paymentEntity?.created_at
          ? new Date(paymentEntity.created_at * 1000)
          : new Date(),
        paymentFailureReason:
          paymentEntity?.error_description ||
          paymentEntity?.error_reason ||
          'Payment failed',
      };
      if (paymentEntity?.id) failFields.razorpayPaymentId = paymentEntity.id;
      if (paymentEntity?.method) failFields.paymentMethod = paymentEntity.method;

      await Booking.findOneAndUpdate(
        { _id: booking._id, paymentStatus: { $ne: 'successful' }, status: { $ne: 'CANCELLED' } },
        {
          $set: failFields,
          $addToSet: { processedWebhookEvents: dedupKey },
        }
      );

      console.log('[Razorpay Webhook] Booking marked failed', {
        bookingId: String(booking._id),
        orderId,
      });
      return res.status(200).json({ received: true, status: 'failed' });
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[Razorpay Webhook] Processing error:', err.message);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
}

module.exports = {
  createOrder,
  verifyPayment,
  recordPaymentFailure,
  handleWebhook,
};
