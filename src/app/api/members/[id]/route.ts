import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { updateMemberSchema } from "@/lib/validators";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const { id } = await params;
  const memberId = Number(id);
  if (!Number.isInteger(memberId) || memberId <= 0) {
    return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
  }

  const result = await query(
    `SELECT m.*, p.name AS plan_name, p.price_cents AS plan_price_cents,
            t.full_name AS trainer_name, w.title AS workout_title, d.title AS diet_title
     FROM members m
     LEFT JOIN membership_plans p ON p.id = m.plan_id AND p.gym_id = m.gym_id
     LEFT JOIN trainers t ON t.id = m.trainer_id AND t.gym_id = m.gym_id
     LEFT JOIN workout_plans w ON w.id = m.workout_plan_id AND w.gym_id = m.gym_id
     LEFT JOIN diet_plans d ON d.id = m.diet_plan_id AND d.gym_id = m.gym_id
     WHERE m.id = $1 AND m.gym_id = $2 LIMIT 1`,
    [memberId, user.gymId]
  );

  if (result.rows.length === 0) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  const [paymentsRes, attendanceRes, historyRes] = await Promise.all([
    query(
      `SELECT pay.id, pay.amount_cents, pay.payment_method, pay.status, pay.reference_code, pay.paid_at::text, p.name AS plan_name
       FROM payments pay
       LEFT JOIN membership_plans p ON p.id = pay.plan_id AND p.gym_id = pay.gym_id
       WHERE pay.member_id = $1 AND pay.gym_id = $2
       ORDER BY pay.paid_at DESC`,
      [memberId, user.gymId]
    ),
    query(
      `SELECT id, check_in_at::text, check_out_at::text, method
       FROM attendance_logs
       WHERE member_id = $1 AND gym_id = $2
       ORDER BY check_in_at DESC
       LIMIT 30`,
      [memberId, user.gymId]
    ),
    query(
      `SELECT id, plan_name, event_type, notes, created_at::text
       FROM membership_history
       WHERE member_id = $1 AND gym_id = $2
       ORDER BY created_at DESC
       LIMIT 20`,
      [memberId, user.gymId]
    ),
  ]);

  return NextResponse.json({
    member: result.rows[0],
    payments: paymentsRes.rows,
    attendance: attendanceRes.rows,
    membershipHistory: historyRes.rows,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const { id } = await params;
  const memberId = Number(id);
  if (!Number.isInteger(memberId) || memberId <= 0) {
    return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    const fields = parsed.data;

    // Validate related entity IDs belong to user.gymId before updating
    if (fields.plan_id !== undefined) {
      const check = await query("SELECT id FROM membership_plans WHERE id = $1 AND gym_id = $2", [
        fields.plan_id,
        user.gymId,
      ]);
      if (check.rows.length === 0) {
        return NextResponse.json({ error: "Membership plan not found" }, { status: 404 });
      }
      values.push(fields.plan_id);
      updates.push(`plan_id = $${values.length}`);
    }
    if (body.trainer_id !== undefined) {
      const tid = body.trainer_id ? Number(body.trainer_id) : null;
      if (tid !== null) {
        const check = await query("SELECT id FROM trainers WHERE id = $1 AND gym_id = $2", [
          tid,
          user.gymId,
        ]);
        if (check.rows.length === 0) {
          return NextResponse.json({ error: "Trainer not found" }, { status: 404 });
        }
      }
      values.push(tid);
      updates.push(`trainer_id = $${values.length}`);
    }
    if (body.workout_plan_id !== undefined) {
      const wid = body.workout_plan_id ? Number(body.workout_plan_id) : null;
      if (wid !== null) {
        const check = await query("SELECT id FROM workout_plans WHERE id = $1 AND gym_id = $2", [
          wid,
          user.gymId,
        ]);
        if (check.rows.length === 0) {
          return NextResponse.json({ error: "Workout plan not found" }, { status: 404 });
        }
      }
      values.push(wid);
      updates.push(`workout_plan_id = $${values.length}`);
    }
    if (body.diet_plan_id !== undefined) {
      const did = body.diet_plan_id ? Number(body.diet_plan_id) : null;
      if (did !== null) {
        const check = await query("SELECT id FROM diet_plans WHERE id = $1 AND gym_id = $2", [
          did,
          user.gymId,
        ]);
        if (check.rows.length === 0) {
          return NextResponse.json({ error: "Diet plan not found" }, { status: 404 });
        }
      }
      values.push(did);
      updates.push(`diet_plan_id = $${values.length}`);
    }

    if (fields.full_name !== undefined) {
      values.push(fields.full_name);
      updates.push(`full_name = $${values.length}`);
    }
    if (fields.email !== undefined) {
      values.push(fields.email.toLowerCase());
      updates.push(`email = $${values.length}`);
    }
    if (fields.phone !== undefined) {
      values.push(fields.phone);
      updates.push(`phone = $${values.length}`);
    }
    if (fields.gender !== undefined) {
      values.push(fields.gender);
      updates.push(`gender = $${values.length}`);
    }
    if (fields.emergency_contact !== undefined) {
      values.push(fields.emergency_contact);
      updates.push(`emergency_contact = $${values.length}`);
    }
    if (fields.status !== undefined) {
      values.push(fields.status);
      updates.push(`status = $${values.length}`);
    }
    if (fields.expiry_date !== undefined) {
      values.push(fields.expiry_date);
      updates.push(`expiry_date = $${values.length}::date`);
    }
    if (fields.notes !== undefined) {
      values.push(fields.notes);
      updates.push(`notes = $${values.length}`);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No fields provided to update" }, { status: 400 });
    }

    updates.push("updated_at = NOW()");
    values.push(memberId, user.gymId);

    const res = await query(
      `UPDATE members SET ${updates.join(", ")} WHERE id = $${values.length - 1} AND gym_id = $${values.length} RETURNING *`,
      values
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    return NextResponse.json({ member: res.rows[0] });
  } catch (err) {
    console.error("PATCH /api/members/[id] error:", err);
    return NextResponse.json({ error: "Failed to update member" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin role required to delete members" }, { status: 403 });
  }

  const { id } = await params;
  const memberId = Number(id);
  if (!Number.isInteger(memberId) || memberId <= 0) {
    return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
  }

  try {
    const res = await query("DELETE FROM members WHERE id = $1 AND gym_id = $2 RETURNING id", [
      memberId,
      user.gymId,
    ]);
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json({ deletedId: memberId });
  } catch (err: unknown) {
    const pgCode =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code: string }).code)
        : "";
    const msg = err instanceof Error ? err.message : String(err);
    if (pgCode === "23503" || msg.includes("foreign key constraint")) {
      return NextResponse.json(
        {
          error:
            "Cannot delete member with existing financial or attendance history. Freeze or expire the membership instead.",
        },
        { status: 409 }
      );
    }
    console.error("DELETE /api/members/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete member" }, { status: 500 });
  }
}
