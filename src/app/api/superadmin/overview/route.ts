import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/superadmin-auth";

export async function GET(request: Request) {
  const { error } = await requireSuperAdmin(request);
  if (error) return error;

  const [gymsRes, mrrRes, weekRes, trendRes] = await Promise.all([
    query<{ total: string; active: string; suspended: string }>(
      `SELECT COUNT(*)::text AS total,
              COUNT(*) FILTER (WHERE status = 'active')::text AS active,
              COUNT(*) FILTER (WHERE status = 'suspended')::text AS suspended
       FROM gyms`
    ),
    query<{ mrr_cents: string }>(
      `SELECT COALESCE(SUM(gs.amount_cents), 0)::text AS mrr_cents
       FROM gym_subscriptions gs
       JOIN gyms g ON g.id = gs.gym_id
       WHERE gs.status = 'active' AND g.status = 'active'`
    ),
    query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM gyms WHERE created_at >= NOW() - INTERVAL '7 days'`
    ),
    query<{ month_label: string; count: string }>(
      `SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon') AS month_label,
              COUNT(*)::text AS count
       FROM gyms
       WHERE created_at >= DATE_TRUNC('month', NOW()) - INTERVAL '5 months'
       GROUP BY DATE_TRUNC('month', created_at)
       ORDER BY DATE_TRUNC('month', created_at) ASC`
    ),
  ]);

  return NextResponse.json({
    stats: {
      totalGyms: Number(gymsRes.rows[0]?.total ?? 0),
      activeGyms: Number(gymsRes.rows[0]?.active ?? 0),
      suspendedGyms: Number(gymsRes.rows[0]?.suspended ?? 0),
      mrrCents: Number(mrrRes.rows[0]?.mrr_cents ?? 0),
      newGymsThisWeek: Number(weekRes.rows[0]?.count ?? 0),
    },
    monthlySignups: trendRes.rows.map((r) => ({
      label: r.month_label,
      value: Number(r.count),
    })),
  });
}
