import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.number().int().min(1, "Must be a valid event id").max(2147483647),
  tickets_booked: z
    .number()
    .int("Must be a whole number")
    .min(1, "Must be at least 1")
    .max(1_000_000),
});
