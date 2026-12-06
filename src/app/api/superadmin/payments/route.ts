import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/superadmin-auth";

export async function GET(request: Request) {
  const { error } = await requireSuperAdmin(request);
  if (error) return error;

  const res = await query(
    `SELECT gs.id, gs.gym_id, g.name AS gym_name, pp.name AS plan_name,
            gs.amount_cents, gs.status, gs.billing_cycle, gs.current_period_end::text
     FROM gym_subscriptions gs
     JOIN gyms g ON g.id = gs.gym_id
     JOIN platform_plans pp ON pp.id = gs.plan_id
     ORDER BY gs.id DESC`
  );
  return NextResponse.json({ subscriptions: res.rows });
}
