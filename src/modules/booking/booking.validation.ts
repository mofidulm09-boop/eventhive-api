import { z } from 'zod';

export const createBookingSchema = z.object({
  event_id: z.number().int().positive('event_id must be a positive number'),
  tickets_booked: z.number().int().positive('Must be at least 1'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;