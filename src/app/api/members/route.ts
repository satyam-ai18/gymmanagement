import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireTenantUser, hashPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { createMemberSchema } from "@/lib/validators";
import { dispatchGymNotification } from "@/lib/notifications";

export async function GET(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "all";
    const planId = searchParams.get("planId")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));
    const offset = (page - 1) * limit;

    const conditions: string[] = ["m.gym_id = $1"];
    const params: unknown[] = [user.gymId];

    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      conditions.push(
        `(m.full_name ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx} OR m.member_code ILIKE $${idx})`
      );
    }

    if (status && status !== "all") {
      params.push(status);
      conditions.push(`m.status = $${params.length}`);
    }

    if (planId && Number.isFinite(Number(planId))) {
      params.push(Number(planId));
      conditions.push(`m.plan_id = $${params.length}`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const countRes = await query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM members m ${whereClause}`,
      params
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const paginatedParams = [...params, limit, offset];
    const result = await query(
      `SELECT m.id, m.member_code, m.full_name, m.email, m.phone, m.gender,
              m.emergency_contact, m.plan_id, p.name AS plan_name, p.price_cents AS plan_price_cents,
              m.trainer_id, m.workout_plan_id, m.diet_plan_id,
              m.status, m.join_date::text, m.expiry_date::text, m.notes, m.created_at::text
       FROM members m
       LEFT JOIN membership_plans p ON p.id = m.plan_id AND p.gym_id = m.gym_id
       ${whereClause}
       ORDER BY m.id DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      paginatedParams
    );

    return NextResponse.json({
      members: result.rows,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    console.error("GET /api/members error:", err);
    return NextResponse.json({ error: "Failed to fetch members" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin" && user.role !== "gym_admin") {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid member data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.toLowerCase();

    const dup = await query<{ id: number }>(
      "SELECT id FROM members WHERE gym_id = $1 AND LOWER(email) = $2 LIMIT 1",
      [user.gymId, email]
    );
    if (dup.rows.length > 0) {
      return NextResponse.json(
        { error: "A member with this email already exists in your gym" },
        { status: 409 }
      );
    }

    const planRes = await query<{ id: number; duration_days: number; price_cents: number }>(
      "SELECT id, duration_days, price_cents FROM membership_plans WHERE id = $1 AND gym_id = $2 LIMIT 1",
      [data.plan_id, user.gymId]
    );
    const plan = planRes.rows[0];
    if (!plan) {
      return NextResponse.json({ error: "Selected plan not found" }, { status: 404 });
    }

    const joinDate = data.join_date || new Date().toISOString().slice(0, 10);
    const expiryObj = new Date(`${joinDate}T00:00:00Z`);
    expiryObj.setUTCDate(expiryObj.getUTCDate() + plan.duration_days);
    const expiryDate = expiryObj.toISOString().slice(0, 10);

    const countRes = await query<{ next_num: string }>(
      "SELECT (COUNT(*) + 1001)::text AS next_num FROM members WHERE gym_id = $1",
      [user.gymId]
    );
    const memberCode = `GYM-${countRes.rows[0]?.next_num || Date.now().toString().slice(-4)}`;

    const inserted = await query<{
      id: number;
      member_code: string;
      full_name: string;
      email: string;
      phone: string;
      status: string;
      join_date: string;
      expiry_date: string;
    }>(
      `INSERT INTO members (
        gym_id, member_code, full_name, email, phone, gender, emergency_contact,
        plan_id, status, join_date, expiry_date, notes, must_change_password
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active', $9::date, $10::date, $11, TRUE)
      RETURNING id, member_code, full_name, email, phone, status, join_date::text, expiry_date::text`,
      [
        user.gymId,
        memberCode,
        data.full_name,
        email,
        data.phone,
        data.gender,
        data.emergency_contact,
        plan.id,
        joinDate,
        expiryDate,
        data.notes,
      ]
    );

    const member = inserted.rows[0];

    let memberLogin: { email: string; temporaryPassword: string; gymName: string } | null = null;
    const existingUser = await query<{ id: number }>(
      "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [email]
    );
    if (existingUser.rows.length === 0) {
      const temporaryPassword = crypto.randomBytes(6).toString("base64url").slice(0, 8);
      const pwHash = await hashPassword(temporaryPassword);
      await query(
        `INSERT INTO users (name, email, password_hash, role, gym_id, must_change_password, member_id)
         VALUES ($1, $2, $3, 'member', $4, TRUE, $5)`,
        [data.full_name, email, pwHash, user.gymId, member.id]
      );
      const gymRow = await query<{ name: string }>(
        "SELECT name FROM gyms WHERE id = $1 LIMIT 1",
        [user.gymId]
      );
      memberLogin = {
        email,
        temporaryPassword,
        gymName: gymRow.rows[0]?.name || "Iron House Gym",
      };
    }

    await query(
      `INSERT INTO payments (gym_id, member_id, plan_id, amount_cents, payment_method, status, reference_code)
       VALUES ($1, $2, $3, $4, $5, 'paid', $6)`,
      [
        user.gymId,
        member.id,
        plan.id,
        plan.price_cents,
        data.payment_method,
        `TXN-${Date.now().toString().slice(-6)}`,
      ]
    );

    await dispatchGymNotification({
      gymId: user.gymId,
      type: "registration",
      title: "New Member Registered",
      message: `Member ${member.member_code} enrolled successfully.`,
      pushBody: "A new member joined your gym.",
      targetUrl: `/dashboard/members/${member.id}`,
      dedupeKey: `reg:${member.id}`,
    });

    return NextResponse.json({ member, memberLogin }, { status: 201 });
  } catch (err) {
    console.error("POST /api/members error:", err);
    return NextResponse.json({ error: "Failed to create member" }, { status: 500 });
  }
}
