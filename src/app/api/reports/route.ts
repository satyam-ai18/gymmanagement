import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const gid = user.gymId;

  const [revRes, expRes, expByCatRes, planRevRes, enquiriesRes] = await Promise.all([
    query<{ total_cents: string }>(
      `SELECT COALESCE(SUM(amount_cents) FILTER (WHERE status = 'paid'), 0)::text AS total_cents
       FROM payments WHERE gym_id = $1`,
      [gid]
    ),
    query<{ total_cents: string }>(
      `SELECT COALESCE(SUM(amount_cents), 0)::text AS total_cents
       FROM expenses WHERE gym_id = $1`,
      [gid]
    ),
    query<{ category: string; total_cents: string }>(
      `SELECT category, COALESCE(SUM(amount_cents), 0)::text AS total_cents
       FROM expenses WHERE gym_id = $1 GROUP BY category ORDER BY SUM(amount_cents) DESC`,
      [gid]
    ),
    query<{ plan_name: string; revenue_cents: string; tx_count: string }>(
      `SELECT COALESCE(p.name, 'Custom') AS plan_name,
              COALESCE(SUM(pay.amount_cents) FILTER (WHERE pay.status = 'paid'), 0)::text AS revenue_cents,
              COUNT(pay.id)::text AS tx_count
       FROM payments pay
       LEFT JOIN membership_plans p ON p.id = pay.plan_id AND p.gym_id = pay.gym_id
       WHERE pay.gym_id = $1
       GROUP BY p.name
       ORDER BY SUM(pay.amount_cents) DESC`,
      [gid]
    ),
    query<{ status: string; count: string }>(
      `SELECT status, COUNT(*)::text AS count FROM enquiries WHERE gym_id = $1 GROUP BY status`,
      [gid]
    ),
  ]);

  const totalRevenueCents = Number(revRes.rows[0]?.total_cents ?? 0);
  const totalExpensesCents = Number(expRes.rows[0]?.total_cents ?? 0);

  return NextResponse.json({
    summary: {
      totalRevenueCents,
      totalExpensesCents,
      netBalanceCents: totalRevenueCents - totalExpensesCents,
    },
    expensesByCategory: expByCatRes.rows.map((r) => ({
      category: r.category,
      totalCents: Number(r.total_cents),
    })),
    revenueByPlan: planRevRes.rows.map((r) => ({
      planName: r.plan_name,
      revenueCents: Number(r.revenue_cents),
      txCount: Number(r.tx_count),
    })),
    enquiryFunnel: enquiriesRes.rows.map((r) => ({
      status: r.status,
      count: Number(r.count),
    })),
  });
}
