require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dbConnect = require('./config/db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const busRoutes = require('./routes/buses');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const { handleWebhook } = require('./controllers/paymentController');

const app = express();
app.use(cors());
// Razorpay webhook verification requires the exact raw body before JSON parsing
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handleWebhook);
app.use(express.json());

// Connect to MongoDB
dbConnect();

// Health check endpoints
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'RideRoute API' });
});

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    service: 'RideRoute API',
    database: states[mongoose.connection.readyState] || 'unknown',
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/buses', busRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// Global error handler (simple)
app.use((err, req, res, next) => {
  console.error(err?.error?.description || err?.message || err);
  const status = err.status || err.statusCode || 500;
  const message = err.message || err?.error?.description || 'Server error';
  res.status(status).json({ error: message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend listening on port ${PORT}`));
