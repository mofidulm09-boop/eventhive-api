import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';
import type { CreateBookingInput } from './booking.validation';

export type BookingRow = {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: string;
  created_at: Date;
  updated_at: Date;
};

export const createBooking = async (
  input: CreateBookingInput,
  userId: number
): Promise<BookingRow> => {
  const { event_id, tickets_booked } = input;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<{
      id: number;
      date: Date;
      price: string;
      available_seats: number;
      organizer_id: number;
    }>(
      `SELECT id, date, price, available_seats, organizer_id
       FROM events WHERE id = $1 FOR UPDATE`,
      [event_id]
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, 'Event not found');
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, 'Organizers cannot book their own events');
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, 'This event has already passed');
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }

    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id]
    );

    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked,
                 total_price, status, created_at, updated_at`,
      [event_id, userId, tickets_booked, totalPrice]
    );

    await client.query('COMMIT');
    return bookingResult.rows[0]!;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const getMyBookings = async (userId: number) => {
  const result = await pool.query<{
    id: number;
    tickets_booked: number;
    total_price: string;
    status: string;
    created_at: Date;
    event_id: number;
    event_title: string;
    event_date: Date;
    event_location: string;
  }>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBooking = async (
  id: number,
  userId: number
): Promise<BookingRow> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query<BookingRow>(
      `SELECT id, event_id, attendee_id, tickets_booked,
              total_price, status, created_at, updated_at
       FROM bookings WHERE id = $1 FOR UPDATE`,
      [id]
    );

    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, 'This booking belongs to another user');
    }
    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    const eventResult = await client.query<{ date: Date }>(
      'SELECT date FROM events WHERE id = $1',
      [booking.event_id]
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, 'Event not found');
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, 'Cannot cancel a booking after the event has started');
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    const updated = await client.query<BookingRow>(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked,
                 total_price, status, created_at, updated_at`,
      [id]
    );

    await client.query('COMMIT');
    return updated.rows[0]!;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};