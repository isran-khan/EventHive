import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required").max(100),
  date: z.iso.datetime({ offset: true, error: "Invalid date format" }),
  location: z.string().trim().min(1, "Location is required").max(255),
  total_seats: z
    .number()
    .int("Must be a whole number")
    .min(1, "Must be at least 1")
    .max(1_000_000),
  price: z.number().min(0, "Must be 0 or greater").max(99_999_999),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });
