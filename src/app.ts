import express from 'express';
import { errorHandler, notFound } from './middleware/error.middleware';
import authRoute from './modules/auth/auth.route';
import bookingRoute from './modules/booking/booking.route';
import eventRoute from './modules/event/event.route';

const app = express();

app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'EventHive API running' });
});

app.use('/api/v1/auth', authRoute);
app.use('/api/v1/events', eventRoute);
app.use('/api/v1/bookings', bookingRoute);

app.use(notFound);
app.use(errorHandler);

export default app;