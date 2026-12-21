import { pool } from '../../config/db';
import type { CreateEventInput } from './event.validation';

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