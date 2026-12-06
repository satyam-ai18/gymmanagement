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
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const result = await query<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: SessionUser["role"];
      gym_id: number;
      member_id: number | null;
      must_change_password: boolean;
      gym_status: string;
    }>(
      `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.gym_id, u.member_id, u.must_change_password, g.status AS gym_status
       FROM users u
       JOIN gyms g ON g.id = u.gym_id
       WHERE LOWER(u.email) = $1
       LIMIT 1`,
      [email]
    );

    const user = result.rows[0];
    if (!user || user.role === "super_admin") {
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
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      gymId: user.gym_id,
      memberId: user.member_id,
      mustChangePassword: user.must_change_password,
    };

    const token = await signSessionToken(sessionUser);
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");
    const redirectTo = user.must_change_password
      ? "/change-password"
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
