import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireSuperAdmin, writeAuditLog } from "@/lib/superadmin-auth";

const updateGymStatusSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["active", "suspended"]),
});

export async function GET(request: Request) {
  const { error } = await requireSuperAdmin(request);
  if (error) return error;

  const res = await query<{
    id: number;
    slug: string;
    name: string;
    city: string;
    status: string;
    created_at: string;
    plan_name: string | null;
    member_count: string;
  }>(
    `SELECT g.id, g.slug, g.name, COALESCE(NULLIF(g.city, ''), gs_set.city, '') AS city,
            g.status, g.created_at::text,
            pp.name AS plan_name,
            (SELECT COUNT(*)::text FROM members m WHERE m.gym_id = g.id) AS member_count
     FROM gyms g
     LEFT JOIN gym_settings gs_set ON gs_set.gym_id = g.id
     LEFT JOIN gym_subscriptions gsub ON gsub.gym_id = g.id AND gsub.status = 'active'
     LEFT JOIN platform_plans pp ON pp.id = gsub.plan_id
     ORDER BY g.id ASC`
  );

  return NextResponse.json({ gyms: res.rows });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireSuperAdmin(request);
  if (error) return error;

  const body = await request.json();
  const parsed = updateGymStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid gym update payload" }, { status: 400 });
  }

  const updated = await query<{ id: number; name: string; status: string }>(
    `UPDATE gyms SET status = $1 WHERE id = $2 RETURNING id, name, status`,
    [parsed.data.status, parsed.data.id]
  );

  if (updated.rows.length === 0) {
    return NextResponse.json({ error: "Gym not found" }, { status: 404 });
  }

  await writeAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: parsed.data.status === "suspended" ? "GYM_SUSPENDED" : "GYM_ACTIVATED",
    targetType: "gym",
    targetId: parsed.data.id,
    details: { name: updated.rows[0].name, status: parsed.data.status },
    userAgent: request.headers.get("user-agent") || "",
  });

  return NextResponse.json({ gym: updated.rows[0] });
}
