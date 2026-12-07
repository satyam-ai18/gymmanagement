import { z } from "zod";

/**
 * Reusable name validator: 2-60 chars, letters/spaces/dots/apostrophes/hyphens only (no numbers).
 */
export function humanNameSchema(label = "Name", max = 60) {
  return z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(max, `${label} must be at most ${max} characters`)
    .regex(/^[A-Za-z][A-Za-z\s.'-]*$/, `${label} cannot contain numbers or symbols`);
}

/**
 * Reusable 10-digit mobile number validator (no more than 10 digits).
 */
export const mobileSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "Mobile number must be exactly 10 digits");

export const optionalMobileSchema = z
  .union([z.literal(""), mobileSchema])
  .optional()
  .default("");

/**
 * Reusable Gmail validator: must end with @gmail.com.
 */
export const gmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Valid Gmail address is required")
  .max(100, "Email must be at most 100 characters")
  .refine((val) => val.endsWith("@gmail.com"), "Email must end with @gmail.com");

export const optionalGmailSchema = z
  .union([z.literal(""), gmailSchema])
  .optional()
  .default("");

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  gym_name: z.string().trim().min(2, "Gym name must be at least 2 characters").max(80),
  name: humanNameSchema("Owner name", 60),
  email: gmailSchema,
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export const createMemberSchema = z.object({
  full_name: humanNameSchema("Full name", 60),
  email: gmailSchema,
  phone: mobileSchema,
  gender: z.enum(["male", "female", "other"]).default("other"),
  emergency_contact: z.string().trim().max(60).optional().default(""),
  plan_id: z.coerce.number().int().positive("Select a valid membership plan"),
  join_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid join date").optional(),
  payment_method: z.enum(["cash", "card", "upi", "bank_transfer"]).optional().default("upi"),
  notes: z.string().trim().max(200).optional().default(""),
});

export const updateMemberSchema = z.object({
  full_name: humanNameSchema("Full name", 60).optional(),
  email: gmailSchema.optional(),
  phone: mobileSchema.optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  emergency_contact: z.string().trim().max(60).optional(),
  plan_id: z.coerce.number().int().positive().optional(),
  status: z.enum(["active", "expired", "frozen", "pending"]).optional(),
  expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().trim().max(200).optional(),
});

export const createPlanSchema = z.object({
  name: z.string().trim().min(2, "Plan name required").max(60),
  duration_days: z.coerce.number().int().min(1).max(1825),
  price_rupees: z.coerce.number().min(0).max(500000),
  description: z.string().trim().max(160).optional().default(""),
  features: z.array(z.string().trim().min(1).max(60)).optional().default([]),
});

export const checkInSchema = z.object({
  member_id: z.coerce.number().int().positive(),
  action: z.enum(["check_in", "check_out"]).optional().default("check_in"),
  method: z.enum(["desk", "qr", "manual"]).optional().default("desk"),
});

export const recordPaymentSchema = z.object({
  member_id: z.coerce.number().int().positive(),
  plan_id: z.coerce.number().int().positive(),
  amount_rupees: z.coerce.number().min(0).max(500000),
  payment_method: z.enum(["cash", "card", "upi", "bank_transfer"]).default("upi"),
  status: z.enum(["paid", "pending"]).optional().default("paid"),
  renew_membership: z.boolean().optional().default(true),
});
