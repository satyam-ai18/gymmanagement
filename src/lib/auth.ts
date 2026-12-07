import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";

export const SESSION_COOKIE_NAME = "gymos_session";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: "super_admin" | "gym_admin" | "admin" | "staff" | "trainer" | "member";
  gymId: number;
  gymName?: string;
  memberId?: number | null;
  mustChangePassword?: boolean;
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "gymos-super-secret-dev-key-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: String(user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    gymId: user.gymId,
    gymName: user.gymName ?? "",
    memberId: user.memberId ?? null,
    mustChangePassword: Boolean(user.mustChangePassword),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || !payload.email || !payload.name) return null;
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) return null;

    if (
      payload.gymId === undefined ||
      payload.gymId === null ||
      typeof payload.gymId === "boolean"
    ) {
      return null;
    }
    const gymId = Number(payload.gymId);
    if (!Number.isInteger(gymId) || gymId <= 0) return null;

    const role = payload.role;
    if (
      role !== "super_admin" &&
      role !== "gym_admin" &&
      role !== "admin" &&
      role !== "staff" &&
      role !== "trainer" &&
      role !== "member"
    ) {
      return null;
    }

    return {
      id: userId,
      name: String(payload.name),
      email: String(payload.email),
      role,
      gymId,
      gymName: payload.gymName ? String(payload.gymName) : undefined,
      memberId: payload.memberId ? Number(payload.memberId) : null,
      mustChangePassword: Boolean(payload.mustChangePassword),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireTenantUser(): Promise<
  | { user: SessionUser; error: null }
  | { user: null; error: NextResponse }
> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const membershipRes = await query<{
    id: number;
    name: string;
    email: string;
    role: SessionUser["role"];
    gym_id: number;
    member_id: number | null;
    must_change_password: boolean;
    member_must_change_password: boolean | null;
    gym_status: string;
    gym_name: string;
  }>(
    `SELECT u.id, u.name, u.email, u.role, u.gym_id, u.member_id, u.must_change_password,
            m.must_change_password AS member_must_change_password, g.status AS gym_status, g.name AS gym_name
     FROM users u
     JOIN gyms g ON g.id = u.gym_id
     LEFT JOIN members m ON m.id = u.member_id AND m.gym_id = u.gym_id
     WHERE u.id = $1 AND u.gym_id = $2
     LIMIT 1`,
    [sessionUser.id, sessionUser.gymId]
  );
  const row = membershipRes.rows[0];
  if (!row) {
    return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (row.gym_status !== "active") {
    return {
      user: null,
      error: NextResponse.json({ error: "Forbidden: Gym account is not active" }, { status: 403 }),
    };
  }
  if (row.role === "member" || row.role === "super_admin") {
    return {
      user: null,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  const mustChangePassword = Boolean(row.must_change_password || row.member_must_change_password);
  if (mustChangePassword) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Password change required", redirectTo: "/change-password" },
        { status: 403 }
      ),
    };
  }
  return {
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      gymId: row.gym_id,
      gymName: row.gym_name,
      memberId: row.member_id,
      mustChangePassword,
    },
    error: null,
  };
}

export async function requireActiveGymAccount(options?: {
  allowMustChangePassword?: boolean;
}): Promise<
  | { user: SessionUser; error: null }
  | { user: null; error: NextResponse }
> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const res = await query<{
    id: number;
    name: string;
    email: string;
    role: SessionUser["role"];
    gym_id: number;
    member_id: number | null;
    must_change_password: boolean;
    member_must_change_password: boolean | null;
    gym_status: string;
    gym_name: string;
  }>(
    `SELECT u.id, u.name, u.email, u.role, u.gym_id, u.member_id, u.must_change_password,
            m.must_change_password AS member_must_change_password, g.status AS gym_status, g.name AS gym_name
     FROM users u
     JOIN gyms g ON g.id = u.gym_id
     LEFT JOIN members m ON m.id = u.member_id AND m.gym_id = u.gym_id
     WHERE u.id = $1 AND u.gym_id = $2
     LIMIT 1`,
    [sessionUser.id, sessionUser.gymId]
  );
  const row = res.rows[0];
  if (!row) {
    return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (row.gym_status !== "active") {
    return {
      user: null,
      error: NextResponse.json({ error: "Forbidden: Gym account is not active" }, { status: 403 }),
    };
  }
  const mustChangePassword = Boolean(row.must_change_password || row.member_must_change_password);
  if (mustChangePassword && !options?.allowMustChangePassword) {
    return {
      user: null,
      error: NextResponse.json(
        {
          error: "Password change required",
          redirectTo: row.role === "member" ? "/member/set-password" : "/change-password",
        },
        { status: 403 }
      ),
    };
  }
  return {
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      gymId: row.gym_id,
      gymName: row.gym_name,
      memberId: row.member_id,
      mustChangePassword,
    },
    error: null,
  };
}
