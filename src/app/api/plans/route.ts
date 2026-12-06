import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { createPlanSchema } from "@/lib/validators";

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const result = await query(
    `SELECT p.*, COUNT(m.id)::int AS active_members
     FROM membership_plans p
     LEFT JOIN members m ON m.plan_id = p.id AND m.gym_id = p.gym_id AND m.status = 'active'
     WHERE p.gym_id = $1
     GROUP BY p.id
     ORDER BY p.duration_days ASC, p.id ASC`,
    [user.gymId]
  );

  return NextResponse.json({ plans: result.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden: Admin or staff role required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createPlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid plan payload" },
        { status: 400 }
      );
    }

    const { name, duration_days, price_rupees, description, features } = parsed.data;
    const priceCents = Math.round(price_rupees * 100);

    const inserted = await query(
      `INSERT INTO membership_plans (gym_id, name, duration_days, price_cents, description, features_json)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING *`,
      [user.gymId, name, duration_days, priceCents, description, JSON.stringify(features)]
    );

    return NextResponse.json({ plan: inserted.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/plans error:", err);
    return NextResponse.json({ error: "Failed to create plan (name may already exist)" }, { status: 500 });
  }
}
