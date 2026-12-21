import authRoute from './modules/auth/auth.route';
import express from 'express';
import { errorHandler, notFound } from './middleware/error.middleware';

const app = express();

app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'EventHive API running' });
});

// ===== route gulo ekhane jog hobe =====
// app.use('/api/v1/auth', authRoute);
// app.use('/api/v1/events', eventRoute);
// app.use('/api/v1/bookings', bookingRoute);
// ======================================
app.use('/api/v1/auth', authRoute);
app.use(notFound);
app.use(errorHandler);

export default app;