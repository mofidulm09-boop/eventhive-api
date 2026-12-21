import { z } from 'zod';

export const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().min(1, 'Description is required'),
  category: z.string().trim().min(1, 'Category is required'),
  date: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Date must be a valid date'),
  location: z.string().trim().min(1, 'Location is required'),
  total_seats: z.number().int().positive('total_seats must be greater than 0'),
  price: z.number().nonnegative('price must be 0 or greater'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;