import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
  type SessionUser,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const rateKey = `login:${ip}:${email}`;

    // Check rate limit / lockout (max 10 failed attempts per 10 minutes)
    const rateRes = await query<{ failed_count: number; locked_until: string | null }>(
      `SELECT failed_count, locked_until::text FROM auth_attempts WHERE identifier = $1 LIMIT 1`,
      [rateKey]
    );
    const attempt = rateRes.rows[0];
    if (attempt?.locked_until && new Date(attempt.locked_until).getTime() > Date.now()) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again in 10 minutes." },
        { status: 429 }
      );
    }

    const recordFailure = async () => {
      await query(
        `INSERT INTO auth_attempts (identifier, failed_count, locked_until, updated_at)
         VALUES ($1, 1, NULL, NOW())
         ON CONFLICT (identifier) DO UPDATE SET
           failed_count = CASE
             WHEN auth_attempts.updated_at < NOW() - INTERVAL '10 minutes' THEN 1
             ELSE auth_attempts.failed_count + 1
           END,
           locked_until = CASE
             WHEN (
               CASE
                 WHEN auth_attempts.updated_at < NOW() - INTERVAL '10 minutes' THEN 1
                 ELSE auth_attempts.failed_count + 1
               END
             ) >= 10 THEN NOW() + INTERVAL '10 minutes'
             ELSE NULL
           END,
           updated_at = NOW()`,
        [rateKey]
      );
    };

    const result = await query<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: SessionUser["role"];
      gym_id: number;
      member_id: number | null;
      must_change_password: boolean;
      member_must_change_password: boolean | null;
      gym_status: string;
      gym_name: string;
    }>(
      `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.gym_id, u.member_id,
              u.must_change_password, m.must_change_password AS member_must_change_password,
              g.status AS gym_status, g.name AS gym_name
       FROM users u
       JOIN gyms g ON g.id = u.gym_id
       LEFT JOIN members m ON m.id = u.member_id AND m.gym_id = u.gym_id
       WHERE LOWER(u.email) = $1
       LIMIT 1`,
      [email]
    );

    const user = result.rows[0];
    if (!user || user.role === "super_admin") {
      await recordFailure();
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.gym_status !== "active") {
      return NextResponse.json(
        { error: "Gym account is suspended. Contact platform administrator." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.password_hash);
    if (!valid) {
      await recordFailure();
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Clear failed attempts on success
    await query("DELETE FROM auth_attempts WHERE identifier = $1", [rateKey]);

    const mustChangePassword = Boolean(
      user.must_change_password || user.member_must_change_password
    );

    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      gymId: user.gym_id,
      gymName: user.gym_name,
      memberId: user.member_id,
      mustChangePassword,
    };

    const token = await signSessionToken(sessionUser);
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");
    const redirectTo = mustChangePassword
      ? user.role === "member"
        ? "/member/set-password"
        : "/change-password"
      : user.role === "member"
        ? "/member"
        : "/dashboard";
    const response = NextResponse.json({ user: sessionUser, redirectTo });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Failed to authenticate" }, { status: 500 });
  }
}
