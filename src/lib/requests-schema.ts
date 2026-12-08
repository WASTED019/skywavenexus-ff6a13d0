import { z } from "zod";

const optionalText = (maxLength: number) => z.string().trim().max(maxLength).default("");

const divisionDetailsSchema = z
  .record(z.string().trim().min(1).max(80), z.string().trim().max(1000))
  .default({})
  .refine((details) => Object.keys(details).length <= 24, "Too many additional details");

export const serviceRequestSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(100),
  phone: z.string().trim().min(7, "Enter a valid contact number").max(20)
    .refine((value) => value.replace(/\D/g, "").length >= 7, "Enter a valid contact number"),
  whatsapp: optionalText(20),
  email: z.string().trim().max(255).email("Enter a valid email address").or(z.literal("")).default(""),
  county: optionalText(80),
  town: optionalText(100),
  clientType: optionalText(80),
  divisionId: z.string().trim().min(1).max(100),
  divisionName: z.string().trim().min(1).max(160),
  serviceId: z.string().trim().min(1).max(100),
  serviceName: z.string().trim().min(1).max(160),
  description: z.string().trim().min(10, "Add a short description (at least 10 characters)").max(1000),
  urgency: z.enum(["Low", "Medium", "High"]).default("Medium"),
  followUpMethod: z.enum(["WhatsApp", "Phone call", "Email"]).or(z.literal("")).default(""),
  followUpDate: z.string().date().or(z.literal("")).default(""),
  divisionDetails: divisionDetailsSchema,
}).strict();

export type ServiceRequestInput = z.input<typeof serviceRequestSchema>;
export type ServiceRequestPayload = z.output<typeof serviceRequestSchema>;