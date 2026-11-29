import { z } from "zod";
const email = z.string().trim().toLowerCase().pipe(z.email("Invalid email address").max(255));

export const signupSchema =z.object({
    name: z.string().trim().min(1,"name is requared").max(100),
    email,
    password: z.string().trim().min(6,"password must be at least 6 cerecters").max(72,"password must be at most 72 cerecters"),
    role: z.enum(["attendee", "organizer"]).default("attendee")
})

export const  loginSchema = z.object({
    email,
    password: z.string().min(1,"Password is required")
})