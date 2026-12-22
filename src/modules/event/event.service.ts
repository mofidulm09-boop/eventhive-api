import { AppError } from '../../utils/AppError';
import { pool } from '../../config/db';
import type { CreateEventInput, UpdateEventInput } from './event.validation';

export type EventRow = {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
};

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number
): Promise<EventRow> => {
  const { title, description, category, date, location, total_seats, price } = input;

  const result = await pool.query<EventRow>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING id, title, description, category, date, location,
               total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    [title, description, category, date, location, total_seats, price, organizerId]
  );

  return result.rows[0]!;
};


const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

export const getAllEvents = async (search?: string): Promise<EventRow[]> => {
  if (search) {
    const result = await pool.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result.rows;
  }

  const result = await pool.query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC`
  );
  return result.rows;
};

type EventJoinRow = EventRow & {
  organizer_name: string;
  organizer_email: string;
};

export const getEventById = async (id: number) => {
  const result = await pool.query<EventJoinRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, 'Event not found');
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};


export const updateEvent = async (
  id: number,
  input: UpdateEventInput,
  userId: number
): Promise<EventRow> => {
  const existing = await pool.query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1`,
    [id]
  );

  const event = existing.rows[0];
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, 'You are not the owner of this event');
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  const allowed = [
    'title', 'description', 'category', 'date', 'location', 'total_seats', 'price',
  ] as const;

  for (const key of allowed) {
    const value = input[key];
    if (value !== undefined) {
      fields.push(`${key} = $${i}`);
      values.push(value);
      i++;
    }
  }

  if (input.total_seats !== undefined) {
    const soldResult = await pool.query<{ sold: string }>(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );
    const sold = Number(soldResult.rows[0]?.sold ?? 0);
    const newAvailable = input.total_seats - sold;

    if (newAvailable < 0) {
      throw new AppError(400, 'total_seats cannot be lower than tickets already sold');
    }

    fields.push(`available_seats = $${i}`);
    values.push(newAvailable);
    i++;
  }

  fields.push('updated_at = NOW()');
  values.push(id);

  const result = await pool.query<EventRow>(
    `UPDATE events SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING ${EVENT_COLUMNS}`,
    values
  );

  return result.rows[0]!;
};

export const deleteEvent = async (id: number, userId: number): Promise<void> => {
  const existing = await pool.query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1`,
    [id]
  );

  const event = existing.rows[0];
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, 'You are not the owner of this event');
  }

  const confirmed = await pool.query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [id]
  );

  if (Number(confirmed.rows[0]?.count ?? 0) > 0) {
    throw new AppError(400, 'Event cannot be deleted because it has confirmed bookings');
  }

  await pool.query('DELETE FROM events WHERE id = $1', [id]);
};