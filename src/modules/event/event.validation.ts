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

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty').optional(),
    description: z.string().trim().min(1, 'Description cannot be empty').optional(),
    category: z.string().trim().min(1, 'Category cannot be empty').optional(),
    date: z
      .string()
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Date must be a valid date')
      .optional(),
    location: z.string().trim().min(1, 'Location cannot be empty').optional(),
    total_seats: z.number().int().positive('total_seats must be greater than 0').optional(),
    price: z.number().nonnegative('price must be 0 or greater').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;