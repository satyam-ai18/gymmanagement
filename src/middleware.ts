import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "gymos_session";

const ALLOWED_WHILE_MUST_CHANGE = new Set([
  "/member/set-password",
  "/change-password",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/api/auth/change-password",
  "/api/auth/logout",
  "/api/auth/me",
  "/api/auth/login",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]);

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "gymos-super-secret-dev-key-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return NextResponse.next();

  let mustChangePassword = false;
  let role = "";
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    mustChangePassword = Boolean(payload.mustChangePassword);
    role = String(payload.role || "");
  } catch {
    return NextResponse.next();
  }

  if (!mustChangePassword) {
    return NextResponse.next();
  }

  if (ALLOWED_WHILE_MUST_CHANGE.has(pathname)) {
    return NextResponse.next();
  }

  const target = role === "member" ? "/member/set-password" : "/change-password";
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Password change required", redirectTo: target },
      { status: 403 }
    );
  }

  const url = request.nextUrl.clone();
  url.pathname = target;
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|models/|assets/|sw.js|manifest.webmanifest).*)",
  ],
};
