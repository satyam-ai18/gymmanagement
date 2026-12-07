import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { dispatchGymNotification } from "@/lib/notifications";
import { gmailSchema, humanNameSchema, mobileSchema } from "@/lib/validators";
import { z } from "zod";

const createTrainerSchema = z.object({
  full_name: humanNameSchema("Full name", 60),
  email: gmailSchema,
  phone: mobileSchema,
  specialty: z.string().trim().min(2).max(60),
  shift: z.string().trim().min(2).max(40),
  status: z.enum(["active", "on_leave", "inactive"]).optional().default("active"),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const result = await query("SELECT * FROM trainers WHERE gym_id = $1 ORDER BY id DESC", [
    user.gymId,
  ]);
  return NextResponse.json({ trainers: result.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin" && user.role !== "gym_admin") {
    return NextResponse.json({ error: "Forbidden: Admin role required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createTrainerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid trainer data" },
      { status: 400 }
    );
  }

  try {
    const d = parsed.data;
    const email = d.email.toLowerCase();
    const inserted = await query(
      `INSERT INTO trainers (gym_id, full_name, email, phone, specialty, shift, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [user.gymId, d.full_name, email, d.phone, d.specialty, d.shift, d.status]
    );

    let trainerLogin: { email: string; temporaryPassword: string; gymName: string } | null = null;
    const existingUser = await query<{ id: number }>(
      "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [email]
    );
    if (existingUser.rows.length === 0) {
      const temporaryPassword = crypto.randomBytes(6).toString("base64url").slice(0, 8);
      const pwHash = await hashPassword(temporaryPassword);
      await query(
        `INSERT INTO users (name, email, password_hash, role, gym_id, must_change_password)
         VALUES ($1, $2, $3, 'trainer', $4, TRUE)`,
        [d.full_name, email, pwHash, user.gymId]
      );
      const gymRow = await query<{ name: string }>(
        "SELECT name FROM gyms WHERE id = $1 LIMIT 1",
        [user.gymId]
      );
      trainerLogin = {
        email,
        temporaryPassword,
        gymName: gymRow.rows[0]?.name || "Iron House Gym",
      };
    }

    return NextResponse.json({ trainer: inserted.rows[0], trainerLogin }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Trainer email already exists in your gym" }, { status: 409 });
  }
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  const id = Number(body.id);
  const status = body.status;
  if (!Number.isInteger(id) || !["active", "on_leave", "inactive"].includes(status)) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const updated = await query<{ id: number; full_name: string; status: string }>(
    "UPDATE trainers SET status = $1 WHERE id = $2 AND gym_id = $3 RETURNING *",
    [status, id, user.gymId]
  );
  if (!updated.rows[0]) {
    return NextResponse.json({ error: "Trainer not found" }, { status: 404 });
  }
  await dispatchGymNotification({
    gymId: user.gymId,
    type: "trainer_schedule",
    title: "Trainer Availability Updated",
    message: `${updated.rows[0].full_name} status changed to ${status.replace(/_/g, " ")}.`,
    pushBody: "A trainer schedule status was updated.",
    targetUrl: "/dashboard/trainers",
  });
  return NextResponse.json({ trainer: updated.rows[0] });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin role required" }, { status: 403 });
  }
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const res = await query("DELETE FROM trainers WHERE id = $1 AND gym_id = $2 RETURNING id", [
    id,
    user.gymId,
  ]);
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Trainer not found" }, { status: 404 });
  }
  return NextResponse.json({ deletedId: id });
}
