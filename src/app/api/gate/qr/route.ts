import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { getTodayDateString, signGateQrToken } from "@/lib/qr-token";

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  if (user.role !== "admin" && user.role !== "gym_admin" && user.role !== "staff") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const nowMs = Date.now();
  const [entryToken, exitToken] = await Promise.all([
    signGateQrToken(user.gymId, "in", nowMs),
    signGateQrToken(user.gymId, "out", nowMs),
  ]);

  const secondsElapsed = Math.floor((nowMs / 1000) % 30);
  const secondsRemaining = Math.max(1, 30 - secondsElapsed);

  return NextResponse.json({
    entryToken,
    exitToken,
    date: getTodayDateString(new Date(nowMs)),
    secondsRemaining,
  });
}
