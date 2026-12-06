import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/superadmin-auth";

const resetSchema = z.object({
  token: z.string().min(16, "Invalid or expired reset link."),
  new_password: z.string().min(8, "Use at least 8 characters.").max(100),
  confirm_password: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    const userAgent = request.headers.get("user-agent") || "";

    // Rate limit: max 10 reset attempts per 10 minutes per IP
    const rateKey = `reset:${ip}:${Math.floor(Date.now() / 600_000)}`;
    const rateRes = await query<{ failed_count: number }>(
      `INSERT INTO auth_attempts (identifier, failed_count, updated_at)
       VALUES ($1, 1, NOW())
       ON CONFLICT (identifier) DO UPDATE SET failed_count = auth_attempts.failed_count + 1, updated_at = NOW()
       RETURNING failed_count`,
      [rateKey]
    );
    if ((rateRes.rows[0]?.failed_count ?? 0) > 10) {
      return NextResponse.json(
        { error: "Too many reset attempts. Please try again in 10 minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reset request." },
        { status: 400 }
      );
    }

    if (
      parsed.data.confirm_password !== undefined &&
      parsed.data.confirm_password !== parsed.data.new_password
    ) {
      return NextResponse.json(
        { error: "The two passwords are different." },
        { status: 400 }
      );
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(parsed.data.token.trim())
      .digest("hex");

    const tokenRes = await query<{
      id: number;
      user_id: number;
      gym_id: number;
      email: string;
      member_id: number | null;
    }>(
      `SELECT prt.id, prt.user_id, prt.gym_id, u.email, u.member_id
       FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id
       WHERE prt.token_hash = $1
         AND prt.used_at IS NULL
         AND prt.expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    const row = tokenRes.rows[0];
    if (!row) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    // Consume the token atomically (single-use)
    const consumed = await query<{ id: number }>(
      `UPDATE password_reset_tokens SET used_at = NOW()
       WHERE id = $1 AND used_at IS NULL
       RETURNING id`,
      [row.id]
    );
    if (consumed.rows.length === 0) {
      return NextResponse.json(
        { error: "This reset link has already been used." },
        { status: 400 }
      );
    }

    const pwHash = await hashPassword(parsed.data.new_password);
    await query(
      `UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE id = $2 AND gym_id = $3`,
      [pwHash, row.user_id, row.gym_id]
    );

    if (row.member_id) {
      await query(
        `UPDATE members SET must_change_password = FALSE, updated_at = NOW() WHERE id = $1 AND gym_id = $2`,
        [row.member_id, row.gym_id]
      );
    }

    await writeAuditLog({
      actorUserId: row.user_id,
      actorEmail: row.email,
      action: "PASSWORD_RESET_COMPLETED",
      targetType: "user",
      targetId: row.user_id,
      details: { gymId: row.gym_id },
      ipAddress: ip,
      userAgent,
    });

    return NextResponse.json({ ok: true, redirectTo: "/login" });
  } catch (err) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
