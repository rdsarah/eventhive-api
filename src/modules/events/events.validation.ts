
import { z } from "zod";

const priceSchema = z
  .number()
  .nonnegative("Price cannot be negative")
  .max(99999999.99, "Price exceeds the maximum allowed value")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
    "Price can have at most two decimal places"
  );

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  date: z.coerce.date({
    error: "A valid event date is required"
  }),
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z
    .number()
    .int()
    .positive("Total seats must be greater than 0"),
  price: priceSchema
});

export const updateEventSchema = z.object({
  title: z.string().trim().min(1, "Title cannot be empty").optional(),
  description: z.string().trim().min(1, "Description cannot be empty").optional(),
  category: z.string().trim().min(1, "Category cannot be empty").optional(),
  date: z.coerce.date({
    error: "A valid event date is required"
  }).optional(),
  location: z.string().trim().min(1, "Location cannot be empty").optional(),
  total_seats: z
    .number()
    .int()
    .positive("Total seats must be greater than 0")
    .optional(),
  price: priceSchema.optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
