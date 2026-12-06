import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { registerSchema } from "@/lib/validators";
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
  type SessionUser,
} from "@/lib/auth";

function buildGymSlug(gymName: string): string {
  const base = gymName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "gym"}-${suffix}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await query<{ id: number }>(
      "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [email]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const slug = buildGymSlug(parsed.data.gym_name);

    // Always create a brand-new isolated gym workspace; never attach to an existing gym.
    const gymRes = await query<{ id: number }>(
      `INSERT INTO gyms (slug, name, status)
       VALUES ($1, $2, 'active')
       RETURNING id`,
      [slug, parsed.data.gym_name]
    );
    const newGymId = gymRes.rows[0].id;

    await query(
      `INSERT INTO gym_settings (gym_id, gym_name)
       VALUES ($1, $2)
       ON CONFLICT (gym_id) DO NOTHING`,
      [newGymId, parsed.data.gym_name]
    );

    const inserted = await query<{
      id: number;
      name: string;
      email: string;
      role: SessionUser["role"];
      gym_id: number;
    }>(
      `INSERT INTO users (name, email, password_hash, role, gym_id)
       VALUES ($1, $2, $3, 'admin', $4)
       RETURNING id, name, email, role, gym_id`,
      [parsed.data.name, email, passwordHash, newGymId]
    );

    const row = inserted.rows[0];
    const user: SessionUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      gymId: row.gym_id,
    };

    const token = await signSessionToken(user);
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");
    const response = NextResponse.json({ user, gym: { id: newGymId, slug, name: parsed.data.gym_name } }, { status: 201 });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error("Register gym error:", error);
    return NextResponse.json({ error: "Failed to create gym workspace" }, { status: 500 });
  }
}
