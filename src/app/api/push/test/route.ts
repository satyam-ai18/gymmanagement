import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { dispatchGymNotification } from "@/lib/notifications";

export async function POST() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const result = await dispatchGymNotification({
    gymId: user.gymId,
    userId: user.id,
    type: "announcement",
    title: "GymOS Test Notification",
    message: "Web Push and in-app notification delivery verified for your account.",
    pushBody: "Push notifications are active for your GymOS workspace.",
    targetUrl: "/dashboard/notifications",
  });

  return NextResponse.json({ ok: true, result });
}
