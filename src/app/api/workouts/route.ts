import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const createWorkoutSchema = z.object({
  title: z.string().trim().min(2).max(140),
  goal: z.string().trim().min(2).max(80),
  level: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  days_per_week: z.coerce.number().int().min(1).max(7),
  exercises_summary: z.string().trim().min(2).max(1000),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const result = await query("SELECT * FROM workout_plans WHERE gym_id = $1 ORDER BY id DESC", [
    user.gymId,
  ]);
  return NextResponse.json({ workouts: result.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  const parsed = createWorkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid workout plan" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const inserted = await query(
    `INSERT INTO workout_plans (gym_id, title, goal, level, days_per_week, exercises_summary)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [user.gymId, d.title, d.goal, d.level, d.days_per_week, d.exercises_summary]
  );
  return NextResponse.json({ workout: inserted.rows[0] }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const res = await query("DELETE FROM workout_plans WHERE id = $1 AND gym_id = $2 RETURNING id", [
    id,
    user.gymId,
  ]);
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Workout plan not found" }, { status: 404 });
  }
  return NextResponse.json({ deletedId: id });
}
