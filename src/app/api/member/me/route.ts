import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireActiveGymAccount } from "@/lib/auth";

export async function GET() {
  const { user, error } = await requireActiveGymAccount();
  if (error) return error;

  if (user.role !== "member" || !user.memberId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const memberRes = await query<{
    id: number;
    member_code: string;
    full_name: string;
    email: string;
    gender: string;
    status: string;
    join_date: string;
    expiry_date: string;
    plan_name: string | null;
    duration_days: number | null;
    trainer_name: string | null;
    workout_title: string | null;
    workout_notes: string | null;
    diet_title: string | null;
    diet_meals: string | null;
    gym_name: string;
  }>(
    `SELECT m.id, m.member_code, m.full_name, m.email, m.gender, m.status,
            m.join_date::text, m.expiry_date::text,
            p.name AS plan_name, p.duration_days,
            t.full_name AS trainer_name,
            w.title AS workout_title, w.exercises_summary AS workout_notes,
            d.title AS diet_title, d.meals_summary AS diet_meals,
            g.name AS gym_name
     FROM members m
     JOIN gyms g ON g.id = m.gym_id
     LEFT JOIN membership_plans p ON p.id = m.plan_id AND p.gym_id = m.gym_id
     LEFT JOIN trainers t ON t.id = m.trainer_id AND t.gym_id = m.gym_id
     LEFT JOIN workout_plans w ON w.id = m.workout_plan_id AND w.gym_id = m.gym_id
     LEFT JOIN diet_plans d ON d.id = m.diet_plan_id AND d.gym_id = m.gym_id
     WHERE m.id = $1 AND m.gym_id = $2
     LIMIT 1`,
    [user.memberId, user.gymId]
  );

  const member = memberRes.rows[0];
  if (!member) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  const [visitsRes, paymentsRes, openRes, rankRes] = await Promise.all([
    query<{ day_num: number; check_in_at: string }>(
      `SELECT EXTRACT(DAY FROM check_in_at)::int AS day_num, check_in_at::text
       FROM attendance_logs
       WHERE gym_id = $1 AND member_id = $2
         AND DATE_TRUNC('month', check_in_at) = DATE_TRUNC('month', NOW())
       ORDER BY check_in_at DESC`,
      [user.gymId, user.memberId]
    ),
    query<{
      id: number;
      amount_cents: number;
      status: string;
      reference_code: string;
      paid_at: string;
      plan_name: string | null;
    }>(
      `SELECT py.id, py.amount_cents, py.status, py.reference_code, py.paid_at::text,
              pl.name AS plan_name
       FROM payments py
       LEFT JOIN membership_plans pl ON pl.id = py.plan_id AND pl.gym_id = py.gym_id
       WHERE py.gym_id = $1 AND py.member_id = $2
       ORDER BY py.paid_at DESC
       LIMIT 10`,
      [user.gymId, user.memberId]
    ),
    query<{ id: number }>(
      `SELECT id FROM attendance_logs
       WHERE gym_id = $1 AND member_id = $2 AND check_out_at IS NULL
       LIMIT 1`,
      [user.gymId, user.memberId]
    ),
    query<{ rank: string }>(
      `WITH counts AS (
         SELECT m.id, COUNT(a.id) AS visits
         FROM members m
         LEFT JOIN attendance_logs a ON a.member_id = m.id AND a.gym_id = m.gym_id
         WHERE m.gym_id = $1 AND m.gender = $2
         GROUP BY m.id
       ),
       ranked AS (
         SELECT id, RANK() OVER (ORDER BY visits DESC) AS r FROM counts
       )
       SELECT r::text AS rank FROM ranked WHERE id = $3 LIMIT 1`,
      [user.gymId, member.gender, user.memberId]
    ),
  ]);

  const expiryMs = new Date(`${member.expiry_date}T00:00:00Z`).getTime();
  const daysLeft = Math.max(0, Math.ceil((expiryMs - Date.now()) / 86_400_000));

  return NextResponse.json({
    member: {
      ...member,
      daysLeft,
      insideNow: openRes.rows.length > 0,
      rank: rankRes.rows[0]?.rank ? `#${rankRes.rows[0].rank}` : "—",
    },
    visitDays: Array.from(new Set(visitsRes.rows.map((v) => v.day_num))),
    visitsThisMonth: visitsRes.rows.length,
    payments: paymentsRes.rows,
  });
}
