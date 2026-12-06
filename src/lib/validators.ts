import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  gym_name: z.string().trim().min(2, "Gym name must be at least 2 characters").max(140),
  name: z.string().trim().min(2, "Owner name must be at least 2 characters").max(120),
  email: z.string().trim().email("Valid email required").max(160),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export const createMemberSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(140),
  email: z.string().trim().email("Valid email is required").max(160),
  phone: z.string().trim().min(7, "Phone number is required").max(32),
  gender: z.enum(["male", "female", "other"]).default("other"),
  emergency_contact: z.string().trim().max(160).optional().default(""),
  plan_id: z.coerce.number().int().positive("Select a valid membership plan"),
  join_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid join date").optional(),
  payment_method: z.enum(["cash", "card", "upi", "bank_transfer"]).optional().default("upi"),
  notes: z.string().trim().max(500).optional().default(""),
});

export const updateMemberSchema = z.object({
  full_name: z.string().trim().min(2).max(140).optional(),
  email: z.string().trim().email().max(160).optional(),
  phone: z.string().trim().min(7).max(32).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  emergency_contact: z.string().trim().max(160).optional(),
  plan_id: z.coerce.number().int().positive().optional(),
  status: z.enum(["active", "expired", "frozen", "pending"]).optional(),
  expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const createPlanSchema = z.object({
  name: z.string().trim().min(2, "Plan name required").max(100),
  duration_days: z.coerce.number().int().min(1).max(1825),
  price_rupees: z.coerce.number().min(0).max(500000),
  description: z.string().trim().max(300).optional().default(""),
  features: z.array(z.string().trim().min(1)).optional().default([]),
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
