import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const SUPERADMIN_COOKIE_NAME = "gymos_sa_session";
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function getSuperAdminSecret(): Uint8Array {
  const secret =
    process.env.SUPER_ADMIN_JWT_SECRET ||
    process.env.JWT_SECRET ||
    "gymos-superadmin-secret-key-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export function hashUserAgent(ua: string): string {
  return crypto.createHash("sha256").update(ua || "unknown").digest("hex").slice(0, 32);
}

function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpCode(base32Secret: string, timeMs = Date.now()): string {
  const key = decodeBase32(base32Secret);
  const counter = Math.floor(timeMs / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(base32Secret: string, code: string, nowMs = Date.now()): boolean {
  const clean = code.trim();
  if (!/^\d{6}$/.test(clean)) return false;
  for (const delta of [-1, 0, 1]) {
    const expected = generateTotpCode(base32Secret, nowMs + delta * 30_000);
    if (crypto.timingSafeEqual(Buffer.from(clean), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}

export interface SuperAdminUser {
  id: number;
  name: string;
  email: string;
  role: "super_admin";
}

export async function signSuperAdminToken(
  user: SuperAdminUser,
  uaHash: string
): Promise<string> {
  return new SignJWT({
    sub: String(user.id),
    name: user.name,
    email: user.email,
    role: "super_admin",
    uaHash,
    sid: crypto.randomUUID(),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(getSuperAdminSecret());
}

export async function requireSuperAdmin(request?: Request): Promise<
  | { user: SuperAdminUser; error: null }
  | { user: null; error: NextResponse }
> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SUPERADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    }

    const { payload } = await jwtVerify(token, getSuperAdminSecret());
    if (payload.role !== "super_admin" || !payload.sub || !payload.uaHash) {
      return { user: null, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }

    const reqUa =
      request?.headers.get("user-agent") ?? (await headers()).get("user-agent") ?? "unknown";
    if (hashUserAgent(reqUa) !== String(payload.uaHash)) {
      return {
        user: null,
        error: NextResponse.json({ error: "Session bound to another browser" }, { status: 401 }),
      };
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    }

    const dbRes = await query<{ id: number; name: string; email: string; role: string }>(
      "SELECT id, name, email, role FROM users WHERE id = $1 AND role = 'super_admin' LIMIT 1",
      [userId]
    );
    const row = dbRes.rows[0];
    if (!row) {
      return { user: null, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }

    return {
      user: { id: row.id, name: row.name, email: row.email, role: "super_admin" },
      error: null,
    };
  } catch {
    return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
}

export async function writeAuditLog(entry: {
  actorUserId?: number | null;
  actorEmail?: string;
  action: string;
  targetType?: string;
  targetId?: string | number;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  await query(
    `INSERT INTO audit_logs (actor_user_id, actor_email, action, target_type, target_id, details_json, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
    [
      entry.actorUserId ?? null,
      entry.actorEmail ?? "",
      entry.action,
      entry.targetType ?? "",
      entry.targetId !== undefined ? String(entry.targetId) : "",
      JSON.stringify(entry.details ?? {}),
      entry.ipAddress ?? "",
      (entry.userAgent ?? "").slice(0, 300),
    ]
  );
}
