import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/superadmin-auth";

export async function GET(request: Request) {
  const { error } = await requireSuperAdmin(request);
  if (error) return error;

  const logs = await query(
    `SELECT id, actor_email, action, target_type, target_id, details_json, ip_address, created_at::text
     FROM audit_logs
     ORDER BY id DESC
     LIMIT 30`
  );

  return NextResponse.json({
    controls: [
      "Password and 6-digit TOTP code on every sign in",
      "The /admin link is only a login page. Opening it in another browser gives no access",
      "Sign-in is HttpOnly, Secure, SameSite=Strict, bound to browser User-Agent, 30m expiry",
      "Wrong tries are rate limited (5 tries), then locked for 15 minutes",
      "Every admin action is saved in audit_logs",
      "New device sign-in records a security alert",
    ],
    auditLogs: logs.rows,
  });
}
