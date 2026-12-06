import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const createDietSchema = z.object({
  title: z.string().trim().min(2).max(140),
  goal: z.string().trim().min(2).max(80),
  daily_calories: z.coerce.number().int().min(800).max(8000),
  protein_grams: z.coerce.number().int().min(20).max(500),
  carbs_grams: z.coerce.number().int().min(0).max(1000),
  fat_grams: z.coerce.number().int().min(10).max(300),
  meals_summary: z.string().trim().min(2).max(1000),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const result = await query("SELECT * FROM diet_plans WHERE gym_id = $1 ORDER BY id DESC", [
    user.gymId,
  ]);
  return NextResponse.json({ diets: result.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  const parsed = createDietSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid diet plan" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const inserted = await query(
    `INSERT INTO diet_plans (gym_id, title, goal, daily_calories, protein_grams, carbs_grams, fat_grams, meals_summary)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      user.gymId,
      d.title,
      d.goal,
      d.daily_calories,
      d.protein_grams,
      d.carbs_grams,
      d.fat_grams,
      d.meals_summary,
    ]
  );
  return NextResponse.json({ diet: inserted.rows[0] }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const res = await query("DELETE FROM diet_plans WHERE id = $1 AND gym_id = $2 RETURNING id", [
    id,
    user.gymId,
  ]);
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Diet plan not found" }, { status: 404 });
  }
  return NextResponse.json({ deletedId: id });
}
