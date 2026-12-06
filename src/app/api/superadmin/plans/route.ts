import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireSuperAdmin, writeAuditLog } from "@/lib/superadmin-auth";

const updatePlanSchema = z.object({
  id: z.coerce.number().int().positive(),
  price_cents: z.coerce.number().int().min(0),
  max_members: z.coerce.number().int().min(1),
});

export async function GET(request: Request) {
  const { error } = await requireSuperAdmin(request);
  if (error) return error;

  const res = await query(
    `SELECT id, slug, name, price_cents, max_members, features_json, is_active
     FROM platform_plans ORDER BY price_cents ASC`
  );
  return NextResponse.json({ plans: res.rows });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireSuperAdmin(request);
  if (error) return error;

  const body = await request.json();
  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid platform plan payload" }, { status: 400 });
  }

  const res = await query(
    `UPDATE platform_plans SET price_cents = $1, max_members = $2
     WHERE id = $3
     RETURNING id, slug, name, price_cents, max_members`,
    [parsed.data.price_cents, parsed.data.max_members, parsed.data.id]
  );
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  await writeAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "PLATFORM_PLAN_UPDATED",
    targetType: "platform_plan",
    targetId: parsed.data.id,
    details: parsed.data,
    userAgent: request.headers.get("user-agent") || "",
  });

  return NextResponse.json({ plan: res.rows[0] });
}
