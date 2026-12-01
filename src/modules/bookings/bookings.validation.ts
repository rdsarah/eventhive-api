import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.number().int().positive("Event ID must be a positive integer"),
  tickets_booked: z.number().int().positive("Tickets booked must be greater than 0")
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;