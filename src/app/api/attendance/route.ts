import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { checkInSchema } from "@/lib/validators";
import { dispatchGymNotification } from "@/lib/notifications";

export async function GET(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const method = searchParams.get("method")?.trim() || "all";

  const conditions: string[] = ["a.gym_id = $1"];
  const params: unknown[] = [user.gymId];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(m.full_name ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`);
  }
  if (method && method !== "all") {
    params.push(method);
    conditions.push(`a.method = $${params.length}`);
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  const [logs, summaryRes] = await Promise.all([
    query(
      `SELECT a.id, a.member_id, m.member_code, m.full_name, m.status AS member_status,
              p.name AS plan_name, a.check_in_at::text, a.check_out_at::text, a.method
       FROM attendance_logs a
       JOIN members m ON m.id = a.member_id AND m.gym_id = a.gym_id
       LEFT JOIN membership_plans p ON p.id = m.plan_id AND p.gym_id = m.gym_id
       ${whereClause}
       ORDER BY a.check_in_at DESC
       LIMIT 60`,
      params
    ),
    query<{ month_visits: string; unique_members: string }>(
      `SELECT COUNT(*)::text AS month_visits,
              COUNT(DISTINCT member_id)::text AS unique_members
       FROM attendance_logs
       WHERE gym_id = $1 AND DATE_TRUNC('month', check_in_at) = DATE_TRUNC('month', NOW())`,
      [user.gymId]
    ),
  ]);

  return NextResponse.json({
    logs: logs.rows,
    monthlySummary: {
      monthVisits: Number(summaryRes.rows[0]?.month_visits ?? 0),
      uniqueMembers: Number(summaryRes.rows[0]?.unique_members ?? 0),
    },
  });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = checkInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid attendance payload" },
        { status: 400 }
      );
    }

    const { member_id, action, method } = parsed.data;
    const memberRes = await query<{ id: number; full_name: string; status: string }>(
      "SELECT id, full_name, status FROM members WHERE id = $1 AND gym_id = $2 LIMIT 1",
      [member_id, user.gymId]
    );
    const member = memberRes.rows[0];
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    if (action === "check_out") {
      const updated = await query(
        `UPDATE attendance_logs
         SET check_out_at = NOW()
         WHERE id = (
           SELECT id FROM attendance_logs
           WHERE member_id = $1 AND gym_id = $2 AND check_out_at IS NULL
           ORDER BY check_in_at DESC
           LIMIT 1
         ) AND gym_id = $2
         RETURNING *`,
        [member_id, user.gymId]
      );
      if (updated.rows.length === 0) {
        return NextResponse.json({ error: "No active check-in found for this member" }, { status: 404 });
      }
      return NextResponse.json({ log: updated.rows[0] });
    }

    const inserted = await query<{ id: number }>(
      `INSERT INTO attendance_logs (gym_id, member_id, method) VALUES ($1, $2, $3) RETURNING *`,
      [user.gymId, member_id, method]
    );

    await dispatchGymNotification({
      gymId: user.gymId,
      type: "attendance",
      title: "Member Check-In",
      message: `Check-in recorded via ${method.toUpperCase()}.`,
      pushBody: `Front-desk check-in recorded (${method.toUpperCase()}).`,
      targetUrl: "/dashboard/attendance",
      dedupeKey: `checkin:${inserted.rows[0].id}`,
    });

    return NextResponse.json({ log: inserted.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/attendance error:", err);
    return NextResponse.json({ error: "Failed to record attendance" }, { status: 500 });
  }
}
