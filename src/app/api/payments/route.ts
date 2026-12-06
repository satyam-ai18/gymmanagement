import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { recordPaymentSchema } from "@/lib/validators";
import { dispatchGymNotification } from "@/lib/notifications";

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const payments = await query(
    `SELECT pay.id, pay.member_id, m.member_code, m.full_name,
            pay.plan_id, p.name AS plan_name, pay.amount_cents,
            pay.payment_method, pay.status, pay.reference_code, pay.paid_at::text
     FROM payments pay
     JOIN members m ON m.id = pay.member_id AND m.gym_id = pay.gym_id
     LEFT JOIN membership_plans p ON p.id = pay.plan_id AND p.gym_id = pay.gym_id
     WHERE pay.gym_id = $1
     ORDER BY pay.paid_at DESC
     LIMIT 60`,
    [user.gymId]
  );

  return NextResponse.json({ payments: payments.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden: Admin or staff role required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = recordPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment payload" },
        { status: 400 }
      );
    }

    const { member_id, plan_id, amount_rupees, payment_method, status, renew_membership } =
      parsed.data;

    const planRes = await query<{ id: number; duration_days: number }>(
      "SELECT id, duration_days FROM membership_plans WHERE id = $1 AND gym_id = $2 LIMIT 1",
      [plan_id, user.gymId]
    );
    const plan = planRes.rows[0];
    if (!plan) {
      return NextResponse.json({ error: "Membership plan not found" }, { status: 404 });
    }

    const memberRes = await query<{ id: number; expiry_date: string }>(
      "SELECT id, expiry_date::text FROM members WHERE id = $1 AND gym_id = $2 LIMIT 1",
      [member_id, user.gymId]
    );
    const member = memberRes.rows[0];
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const amountCents = Math.round(amount_rupees * 100);
    const refCode = `TXN-${Date.now().toString().slice(-6)}`;

    const paymentRes = await query(
      `INSERT INTO payments (gym_id, member_id, plan_id, amount_cents, payment_method, status, reference_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [user.gymId, member_id, plan_id, amountCents, payment_method, status, refCode]
    );

    if (status === "paid" && renew_membership) {
      const todayStr = new Date().toISOString().slice(0, 10);
      const baseStr = member.expiry_date > todayStr ? member.expiry_date : todayStr;
      const newExpiry = new Date(`${baseStr}T00:00:00Z`);
      newExpiry.setUTCDate(newExpiry.getUTCDate() + plan.duration_days);

      await query(
        `UPDATE members
         SET plan_id = $1, status = 'active', expiry_date = $2::date, updated_at = NOW()
         WHERE id = $3 AND gym_id = $4`,
        [plan_id, newExpiry.toISOString().slice(0, 10), member_id, user.gymId]
      );
    }

    await dispatchGymNotification({
      gymId: user.gymId,
      type: status === "paid" ? "payment_received" : "payment_due",
      title: status === "paid" ? "Payment Received" : "Pending Invoice Created",
      message: `Transaction ${refCode} recorded (${status}).`,
      pushBody: status === "paid" ? `Payment ${refCode} received.` : `Pending invoice ${refCode} created.`,
      targetUrl: "/dashboard/payments",
      dedupeKey: `pay:${refCode}:${status}`,
    });

    return NextResponse.json({ payment: paymentRes.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/payments error:", err);
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden: Admin or staff role required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = Number(body.id);
    const action = body.action || "settle";
    if (!Number.isInteger(id) || id <= 0 || !["settle", "refund", "cancel"].includes(action)) {
      return NextResponse.json({ error: "Invalid payment update request" }, { status: 400 });
    }

    const payRes = await query<{
      id: number;
      member_id: number;
      plan_id: number | null;
      status: string;
    }>("SELECT id, member_id, plan_id, status FROM payments WHERE id = $1 AND gym_id = $2 LIMIT 1", [
      id,
      user.gymId,
    ]);

    const pay = payRes.rows[0];
    if (!pay) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const nextStatus = action === "refund" ? "refunded" : action === "cancel" ? "cancelled" : "paid";
    const updated = await query(
      `UPDATE payments SET status = $1, paid_at = NOW() WHERE id = $2 AND gym_id = $3 RETURNING *`,
      [nextStatus, id, user.gymId]
    );

    if (action === "settle" && pay.status === "pending" && pay.plan_id) {
      const [planRes, memberRes] = await Promise.all([
        query<{ duration_days: number }>(
          "SELECT duration_days FROM membership_plans WHERE id = $1 AND gym_id = $2 LIMIT 1",
          [pay.plan_id, user.gymId]
        ),
        query<{ expiry_date: string }>(
          "SELECT expiry_date::text FROM members WHERE id = $1 AND gym_id = $2 LIMIT 1",
          [pay.member_id, user.gymId]
        ),
      ]);
      const plan = planRes.rows[0];
      const member = memberRes.rows[0];
      if (plan && member) {
        const todayStr = new Date().toISOString().slice(0, 10);
        const baseStr = member.expiry_date > todayStr ? member.expiry_date : todayStr;
        const newExpiry = new Date(`${baseStr}T00:00:00Z`);
        newExpiry.setUTCDate(newExpiry.getUTCDate() + plan.duration_days);
        await query(
          `UPDATE members SET plan_id = $1, status = 'active', expiry_date = $2::date, updated_at = NOW()
           WHERE id = $3 AND gym_id = $4`,
          [pay.plan_id, newExpiry.toISOString().slice(0, 10), pay.member_id, user.gymId]
        );
      }
    }

    if (action === "settle") {
      await dispatchGymNotification({
        gymId: user.gymId,
        type: "renewal",
        title: "Membership Renewed",
        message: "Pending payment settled and membership extended.",
        pushBody: "A pending invoice was settled and membership renewed.",
        targetUrl: `/dashboard/members/${pay.member_id}`,
        dedupeKey: `settle:${id}`,
      });
    }

    return NextResponse.json({ payment: updated.rows[0] });
  } catch (err) {
    console.error("PATCH /api/payments error:", err);
    return NextResponse.json({ error: "Failed to settle pending payment" }, { status: 500 });
  }
}
