const crypto = require('crypto');
const Razorpay = require('razorpay');

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// POST /api/payments/create-order
async function createOrder(req, res, next) {
  try {
    const { amount } = req.body;
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({ error: 'Valid positive amount is required' });
    }

    const amountInPaise = Math.round(numericAmount * 100);
    const client = getRazorpayClient();

    if (!client) {
      return res.json({
        orderId: `order_demo_${Date.now()}`,
        amount: amountInPaise,
        currency: 'INR',
        keyId: null,
        mode: 'demo',
      });
    }

    const order = await client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rr_${Date.now()}`,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      mode: 'razorpay',
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/payments/verify
async function verifyPayment(req, res, next) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return res.json({ verified: true, paymentId: razorpay_payment_id || `pay_demo_${Date.now()}`, mode: 'demo' });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification fields' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid payment signature', verified: false });
    }

    res.json({ verified: true, paymentId: razorpay_payment_id, mode: 'razorpay' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createOrder, verifyPayment };
