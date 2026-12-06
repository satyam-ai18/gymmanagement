import { NextResponse } from "next/server";
import {
  requireSuperAdmin,
  SUPERADMIN_COOKIE_NAME,
  writeAuditLog,
} from "@/lib/superadmin-auth";

export async function POST(request: Request) {
  const { user } = await requireSuperAdmin(request);
  if (user) {
    await writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "SUPERADMIN_LOGOUT",
      userAgent: request.headers.get("user-agent") || "",
    });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SUPERADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
