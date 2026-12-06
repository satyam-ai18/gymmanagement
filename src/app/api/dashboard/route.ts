import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const gid = user.gymId;

  try {
    const [
      countsRes,
      newRegRes,
      expiringRes,
      revenueRes,
      pendingPayRes,
      todayCheckinsRes,
      planBreakdownRes,
      recentCheckinsRes,
      recentPaymentsRes,
      recentRegistrationsRes,
      attendanceSeriesRes,
      revenueSeriesRes,
      trainerStatsRes,
    ] = await Promise.all([
      query<{
        total: string;
        active: string;
        frozen: string;
        expired: string;
      }>(
        `SELECT
          COUNT(*)::text AS total,
          COUNT(*) FILTER (WHERE status = 'active')::text AS active,
          COUNT(*) FILTER (WHERE status = 'frozen')::text AS frozen,
          COUNT(*) FILTER (WHERE status = 'expired')::text AS expired
        FROM members WHERE gym_id = $1`,
        [gid]
      ),
      query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM members
         WHERE gym_id = $1 AND join_date >= (CURRENT_DATE - INTERVAL '30 days')::date`,
        [gid]
      ),
      query<{
        id: number;
        member_code: string;
        full_name: string;
        phone: string;
        expiry_date: string;
        plan_name: string | null;
      }>(
        `SELECT m.id, m.member_code, m.full_name, m.phone, m.expiry_date::text, p.name AS plan_name
         FROM members m
         LEFT JOIN membership_plans p ON p.id = m.plan_id AND p.gym_id = m.gym_id
         WHERE m.gym_id = $1
           AND m.status = 'active'
           AND m.expiry_date >= CURRENT_DATE
           AND m.expiry_date <= (CURRENT_DATE + INTERVAL '7 days')::date
         ORDER BY m.expiry_date ASC
         LIMIT 8`,
        [gid]
      ),
      query<{ total_cents: string; month_cents: string }>(
        `SELECT
          COALESCE(SUM(amount_cents) FILTER (WHERE status = 'paid'), 0)::text AS total_cents,
          COALESCE(SUM(amount_cents) FILTER (
            WHERE status = 'paid' AND DATE_TRUNC('month', paid_at) = DATE_TRUNC('month', NOW())
          ), 0)::text AS month_cents
         FROM payments WHERE gym_id = $1`,
        [gid]
      ),
      query<{ count: string; total_cents: string }>(
        `SELECT COUNT(*)::text AS count, COALESCE(SUM(amount_cents), 0)::text AS total_cents
         FROM payments WHERE gym_id = $1 AND status = 'pending'`,
        [gid]
      ),
      query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM attendance_logs
         WHERE gym_id = $1 AND check_in_at::date = CURRENT_DATE`,
        [gid]
      ),
      query<{ plan_name: string; member_count: string }>(
        `SELECT p.name AS plan_name, COUNT(m.id)::text AS member_count
         FROM membership_plans p
         LEFT JOIN members m ON m.plan_id = p.id AND m.gym_id = p.gym_id AND m.status = 'active'
         WHERE p.gym_id = $1
         GROUP BY p.id, p.name
         ORDER BY COUNT(m.id) DESC, p.id ASC`,
        [gid]
      ),
      query<{
        id: number;
        member_id: number;
        member_code: string;
        full_name: string;
        check_in_at: string;
        check_out_at: string | null;
        method: string;
      }>(
        `SELECT a.id, a.member_id, m.member_code, m.full_name,
                a.check_in_at::text, a.check_out_at::text, a.method
         FROM attendance_logs a
         JOIN members m ON m.id = a.member_id AND m.gym_id = a.gym_id
         WHERE a.gym_id = $1
         ORDER BY a.check_in_at DESC
         LIMIT 6`,
        [gid]
      ),
      query<{
        id: number;
        member_id: number;
        full_name: string;
        plan_name: string | null;
        amount_cents: number;
        payment_method: string;
        status: string;
        reference_code: string;
        paid_at: string;
      }>(
        `SELECT pay.id, pay.member_id, m.full_name, p.name AS plan_name, pay.amount_cents,
                pay.payment_method, pay.status, pay.reference_code, pay.paid_at::text
         FROM payments pay
         JOIN members m ON m.id = pay.member_id AND m.gym_id = pay.gym_id
         LEFT JOIN membership_plans p ON p.id = pay.plan_id AND p.gym_id = pay.gym_id
         WHERE pay.gym_id = $1
         ORDER BY pay.paid_at DESC
         LIMIT 6`,
        [gid]
      ),
      query<{
        id: number;
        member_code: string;
        full_name: string;
        status: string;
        join_date: string;
        plan_name: string | null;
      }>(
        `SELECT m.id, m.member_code, m.full_name, m.status, m.join_date::text, p.name AS plan_name
         FROM members m
         LEFT JOIN membership_plans p ON p.id = m.plan_id AND p.gym_id = m.gym_id
         WHERE m.gym_id = $1
         ORDER BY m.join_date DESC, m.id DESC
         LIMIT 5`,
        [gid]
      ),
      query<{ day: string; visits: string }>(
        `SELECT TO_CHAR(d::date, 'Dy') AS day,
                COUNT(a.id)::text AS visits
         FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS d
         LEFT JOIN attendance_logs a ON a.check_in_at::date = d::date AND a.gym_id = $1
         GROUP BY d::date
         ORDER BY d::date ASC`,
        [gid]
      ),
      query<{ month_label: string; amount_cents: string }>(
        `SELECT TO_CHAR(m_start, 'Mon') AS month_label,
                COALESCE(SUM(pay.amount_cents) FILTER (WHERE pay.status = 'paid'), 0)::text AS amount_cents
         FROM generate_series(
           DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
           DATE_TRUNC('month', CURRENT_DATE),
           INTERVAL '1 month'
         ) AS m_start
         LEFT JOIN payments pay ON DATE_TRUNC('month', pay.paid_at) = m_start AND pay.gym_id = $1
         GROUP BY m_start
         ORDER BY m_start ASC`,
        [gid]
      ),
      query<{ total: string; active: string; on_leave: string; clients: string }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE status = 'active')::text AS active,
                COUNT(*) FILTER (WHERE status = 'on_leave')::text AS on_leave,
                COALESCE(SUM(active_clients), 0)::text AS clients
         FROM trainers WHERE gym_id = $1`,
        [gid]
      ),
    ]);

    const counts = countsRes.rows[0];
    const revenue = revenueRes.rows[0];
    const pending = pendingPayRes.rows[0];
    const trStats = trainerStatsRes.rows[0];

    return NextResponse.json({
      stats: {
        totalMembers: Number(counts?.total ?? 0),
        activeMembers: Number(counts?.active ?? 0),
        frozenMembers: Number(counts?.frozen ?? 0),
        expiredMembers: Number(counts?.expired ?? 0),
        newRegistrations: Number(newRegRes.rows[0]?.count ?? 0),
        expiringSoonCount: expiringRes.rows.length,
        monthlyRevenueCents: Number(revenue?.month_cents ?? 0),
        totalRevenueCents: Number(revenue?.total_cents ?? 0),
        pendingPaymentsCount: Number(pending?.count ?? 0),
        pendingPaymentsCents: Number(pending?.total_cents ?? 0),
        todayCheckIns: Number(todayCheckinsRes.rows[0]?.count ?? 0),
        totalTrainers: Number(trStats?.total ?? 0),
        activeTrainers: Number(trStats?.active ?? 0),
        onLeaveTrainers: Number(trStats?.on_leave ?? 0),
        trainerClients: Number(trStats?.clients ?? 0),
      },
      expiringSoon: expiringRes.rows,
      planBreakdown: planBreakdownRes.rows.map((r) => ({
        planName: r.plan_name,
        memberCount: Number(r.member_count),
      })),
      recentCheckIns: recentCheckinsRes.rows,
      recentPayments: recentPaymentsRes.rows,
      recentRegistrations: recentRegistrationsRes.rows,
      attendanceSeries: attendanceSeriesRes.rows.map((r) => ({
        label: r.day,
        value: Number(r.visits),
      })),
      revenueSeries: revenueSeriesRes.rows.map((r) => ({
        label: r.month_label,
        value: Math.round(Number(r.amount_cents) / 100),
      })),
    });
  } catch (err) {
    console.error("Dashboard API error:", err);
    return NextResponse.json({ error: "Failed to load dashboard metrics" }, { status: 500 });
  }
}
