import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { writeAuditLog } from "@/lib/superadmin-auth";

const forgotSchema = z.object({
  email: z.string().email("Please enter a valid email."),
});

const GENERIC_MESSAGE = "If this email is registered, we sent a reset link. Check your inbox.";

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    const userAgent = request.headers.get("user-agent") || "";

    // Rate limit: max 5 password reset requests per 10 minutes per IP
    const rateKey = `forgot:${ip}:${Math.floor(Date.now() / 600_000)}`;
    const rateRes = await query<{ failed_count: number }>(
      `INSERT INTO auth_attempts (identifier, failed_count, updated_at)
       VALUES ($1, 1, NOW())
       ON CONFLICT (identifier) DO UPDATE SET failed_count = auth_attempts.failed_count + 1, updated_at = NOW()
       RETURNING failed_count`,
      [rateKey]
    );
    if ((rateRes.rows[0]?.failed_count ?? 0) > 5) {
      return NextResponse.json(
        { error: "Too many password reset requests. Please try again in 10 minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter your email." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const userRes = await query<{
      id: number;
      email: string;
      role: string;
      gym_id: number;
      gym_status: string;
    }>(
      `SELECT u.id, u.email, u.role, u.gym_id, g.status AS gym_status
       FROM users u
       JOIN gyms g ON g.id = u.gym_id
       WHERE LOWER(u.email) = $1
       LIMIT 1`,
      [email]
    );

    const user = userRes.rows[0];
    if (user && user.role !== "super_admin" && user.gym_status === "active") {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

      // Invalidate previous unused reset tokens for this user
      await query(
        `UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL`,
        [user.id]
      );

      await query(
        `INSERT INTO password_reset_tokens (user_id, gym_id, token_hash, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '30 minutes')`,
        [user.id, user.gym_id, tokenHash]
      );

      const origin = request.headers.get("origin") || new URL(request.url).origin;
      const resetLink = `${origin}/reset-password?token=${rawToken}`;

      if (process.env.NODE_ENV !== "production") {
        console.info(`[GymOS] Password reset link for ${user.email}: ${resetLink}`);
      }

      await writeAuditLog({
        actorUserId: user.id,
        actorEmail: user.email,
        action: "PASSWORD_RESET_REQUESTED",
        targetType: "user",
        targetId: user.id,
        details: { gymId: user.gym_id, expiresMinutes: 30 },
        ipAddress: ip,
        userAgent,
      });
    }

    // Always return the exact same message whether the email exists or not
    return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
  } catch (err) {
    console.error("POST /api/auth/forgot-password error:", err);
    return NextResponse.json({ error: "Unable to process request" }, { status: 500 });
  }
}
