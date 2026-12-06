import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const subscribeSchema = z.object({
  endpoint: z.string().url().max(2000),
  keys: z.object({
    p256dh: z.string().min(10).max(500),
    auth: z.string().min(6).max(200),
  }),
  deviceLabel: z.string().trim().min(1).max(120).optional().default("Browser Device"),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const res = await query(
    `SELECT id, endpoint, device_label, user_agent, is_active, created_at::text, last_used_at::text
     FROM push_subscriptions
     WHERE user_id = $1 AND gym_id = $2
     ORDER BY created_at DESC`,
    [user.id, user.gymId]
  );

  return NextResponse.json({ subscriptions: res.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = subscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid push subscription" },
        { status: 400 }
      );
    }

    const { endpoint, keys, deviceLabel } = parsed.data;
    const userAgent = request.headers.get("user-agent")?.slice(0, 300) || "";

    const existing = await query<{ id: number; user_id: number; gym_id: number }>(
      `SELECT id, user_id, gym_id FROM push_subscriptions WHERE endpoint = $1 LIMIT 1`,
      [endpoint]
    );

    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      if (row.gym_id !== user.gymId || row.user_id !== user.id) {
        return NextResponse.json(
          { error: "Subscription endpoint belongs to another account" },
          { status: 403 }
        );
      }
      const updated = await query(
        `UPDATE push_subscriptions
         SET p256dh = $1, auth = $2, device_label = $3, user_agent = $4, is_active = TRUE
         WHERE id = $5 AND user_id = $6 AND gym_id = $7
         RETURNING id, device_label, is_active`,
        [keys.p256dh, keys.auth, deviceLabel, userAgent, row.id, user.id, user.gymId]
      );
      return NextResponse.json({ subscription: updated.rows[0] });
    }

    const inserted = await query(
      `INSERT INTO push_subscriptions (user_id, gym_id, endpoint, p256dh, auth, user_agent, device_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, device_label, is_active`,
      [user.id, user.gymId, endpoint, keys.p256dh, keys.auth, userAgent, deviceLabel]
    );

    await query(
      `INSERT INTO notification_preferences (user_id, gym_id, push_enabled)
       VALUES ($1, $2, TRUE)
       ON CONFLICT (user_id) DO UPDATE SET push_enabled = TRUE, updated_at = NOW()`,
      [user.id, user.gymId]
    );

    return NextResponse.json({ subscription: inserted.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/push/subscriptions error:", error);
    return NextResponse.json({ error: "Failed to save subscription" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const idParam = searchParams.get("id");
  const endpointParam = searchParams.get("endpoint");

  if (idParam && Number.isInteger(Number(idParam))) {
    await query(
      `DELETE FROM push_subscriptions WHERE id = $1 AND user_id = $2 AND gym_id = $3`,
      [Number(idParam), user.id, user.gymId]
    );
    return NextResponse.json({ removed: true });
  }

  if (endpointParam) {
    await query(
      `DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2 AND gym_id = $3`,
      [endpointParam, user.id, user.gymId]
    );
    return NextResponse.json({ removed: true });
  }

  return NextResponse.json({ error: "Specify subscription id or endpoint" }, { status: 400 });
}
