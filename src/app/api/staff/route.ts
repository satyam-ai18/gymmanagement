import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireTenantUser } from "@/lib/auth";
import { gmailSchema, humanNameSchema, optionalMobileSchema } from "@/lib/validators";

const createStaffSchema = z.object({
  full_name: humanNameSchema("Full name", 60),
  email: gmailSchema,
  phone: optionalMobileSchema,
  role_title: z.string().trim().min(2).max(50).optional().default("Front Desk"),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const res = await query(
    `SELECT id, full_name, email, phone, role_title, status, created_at::text
     FROM staff WHERE gym_id = $1 ORDER BY id DESC`,
    [user.gymId]
  );
  return NextResponse.json({ staff: res.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin" && user.role !== "gym_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid staff payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const res = await query(
    `INSERT INTO staff (gym_id, full_name, email, phone, role_title)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, full_name, email, phone, role_title, status, created_at::text`,
    [user.gymId, d.full_name, d.email.toLowerCase(), d.phone, d.role_title]
  );
  return NextResponse.json({ staffMember: res.rows[0] }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin" && user.role !== "gym_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid staff id" }, { status: 400 });
  }

  await query(`DELETE FROM staff WHERE id = $1 AND gym_id = $2`, [id, user.gymId]);
  return NextResponse.json({ removed: true });
}
