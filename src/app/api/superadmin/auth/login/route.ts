import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import {
  hashUserAgent,
  signSuperAdminToken,
  SUPERADMIN_COOKIE_NAME,
  verifyTotpCode,
  writeAuditLog,
} from "@/lib/superadmin-auth";

const adminLoginSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(1, "Password required"),
  totp: z.string().trim().regex(/^\d{6}$/, "6-digit TOTP code required"),
});

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const userAgent = request.headers.get("user-agent") || "unknown";
  const uaHash = hashUserAgent(userAgent);

  try {
    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const identifier = `sa:${email}:${ip}`;

    const attemptRes = await query<{ failed_count: number; locked_until: string | null }>(
      `SELECT failed_count, locked_until::text FROM auth_attempts WHERE identifier = $1 LIMIT 1`,
      [identifier]
    );
    const attempt = attemptRes.rows[0];
    if (attempt?.locked_until && new Date(attempt.locked_until).getTime() > Date.now()) {
      await writeAuditLog({
        actorEmail: email,
        action: "SUPERADMIN_LOGIN_LOCKED",
        ipAddress: ip,
        userAgent,
      });
      return NextResponse.json(
        { error: "Too many wrong tries. Please wait 15 minutes." },
        { status: 429 }
      );
    }

    const userRes = await query<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: string;
      totp_secret: string | null;
    }>(
      `SELECT id, name, email, password_hash, role, totp_secret
       FROM users
       WHERE LOWER(email) = $1 AND role = 'super_admin'
       LIMIT 1`,
      [email]
    );

    const saUser = userRes.rows[0];
    const passwordOk = saUser ? await verifyPassword(parsed.data.password, saUser.password_hash) : false;
    const totpOk = saUser?.totp_secret ? verifyTotpCode(saUser.totp_secret, parsed.data.totp) : false;

    if (!saUser || !passwordOk || !totpOk) {
      const nextCount = (attempt?.failed_count ?? 0) + 1;
      const lockedUntil =
        nextCount >= MAX_ATTEMPTS
          ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000).toISOString()
          : null;

      await query(
        `INSERT INTO auth_attempts (identifier, failed_count, locked_until, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (identifier)
         DO UPDATE SET failed_count = $2, locked_until = $3, updated_at = NOW()`,
        [identifier, nextCount, lockedUntil]
      );

      await writeAuditLog({
        actorUserId: saUser?.id ?? null,
        actorEmail: email,
        action: "SUPERADMIN_LOGIN_FAILED",
        details: { failedCount: nextCount, locked: Boolean(lockedUntil) },
        ipAddress: ip,
        userAgent,
      });

      const remaining = Math.max(0, MAX_ATTEMPTS - nextCount);
      return NextResponse.json(
        {
          error:
            remaining === 0
              ? "Too many wrong tries. Please wait 15 minutes."
              : `Wrong details. Tries left: ${remaining}`,
        },
        { status: remaining === 0 ? 429 : 401 }
      );
    }

    // Reset failed attempts on success
    await query(`DELETE FROM auth_attempts WHERE identifier = $1`, [identifier]);

    // Check if this browser/device fingerprint is new
    const seenDevice = await query<{ id: number }>(
      `SELECT id FROM audit_logs
       WHERE actor_user_id = $1 AND action = 'SUPERADMIN_LOGIN_SUCCESS'
         AND details_json->>'uaHash' = $2
       LIMIT 1`,
      [saUser.id, uaHash]
    );
    const isNewDevice = seenDevice.rows.length === 0;
    if (isNewDevice) {
      await writeAuditLog({
        actorUserId: saUser.id,
        actorEmail: saUser.email,
        action: "SUPERADMIN_NEW_DEVICE_ALERT",
        details: { uaHash, emailAlertQueued: true, recipient: saUser.email },
        ipAddress: ip,
        userAgent,
      });
      if (process.env.ALERT_WEBHOOK_URL) {
        fetch(process.env.ALERT_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "new_device_superadmin_login",
            email: saUser.email,
            ip,
            userAgent,
          }),
        }).catch(() => {});
      }
    }

    await writeAuditLog({
      actorUserId: saUser.id,
      actorEmail: saUser.email,
      action: "SUPERADMIN_LOGIN_SUCCESS",
      details: { uaHash, isNewDevice },
      ipAddress: ip,
      userAgent,
    });

    const token = await signSuperAdminToken(
      { id: saUser.id, name: saUser.name, email: saUser.email, role: "super_admin" },
      uaHash
    );
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");

    const response = NextResponse.json({
      user: { id: saUser.id, name: saUser.name, email: saUser.email, role: "super_admin" },
      newDeviceAlert: isNewDevice,
    });
    response.cookies.set(SUPERADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: isHttps || process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 30,
    });
    return response;
  } catch (error) {
    console.error("Super admin login error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
