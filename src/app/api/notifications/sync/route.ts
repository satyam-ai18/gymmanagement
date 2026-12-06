import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { syncScheduledReminders } from "@/lib/notifications";

export async function POST() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const result = await syncScheduledReminders(user.gymId);
  return NextResponse.json({ ok: true, ...result });
}
