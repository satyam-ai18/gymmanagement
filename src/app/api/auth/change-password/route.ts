import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import {
  hashPassword,
  requireActiveGymAccount,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

const changePasswordSchema = z.object({
  new_password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export async function POST(request: Request) {
  const { user, error } = await requireActiveGymAccount();
  if (error) return error;

  const body = await request.json();
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password" },
      { status: 400 }
    );
  }

  const hash = await hashPassword(parsed.data.new_password);
  await query(
    `UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE id = $2 AND gym_id = $3`,
    [hash, user.id, user.gymId]
  );

  const updatedUser = { ...user, mustChangePassword: false };
  const token = await signSessionToken(updatedUser);
  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  const response = NextResponse.json({
    ok: true,
    redirectTo: user.role === "member" ? "/member" : "/dashboard",
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
