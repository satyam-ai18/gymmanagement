import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const prefSchema = z.object({
  push_enabled: z.boolean().optional(),
  sound_enabled: z.boolean().optional(),
  events_json: z.record(z.string(), z.boolean()).optional(),
});

const DEFAULT_EVENTS = {
  registration: true,
  expiry: true,
  renewal: true,
  payment_received: true,
  payment_due: true,
  attendance: true,
  trainer_schedule: true,
  announcement: true,
};

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  await query(
    `INSERT INTO notification_preferences (user_id, gym_id)
     VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING`,
    [user.id, user.gymId]
  );

  const res = await query(
    `SELECT user_id, gym_id, push_enabled, sound_enabled, events_json
     FROM notification_preferences
     WHERE user_id = $1 AND gym_id = $2 LIMIT 1`,
    [user.id, user.gymId]
  );

  return NextResponse.json({
    preferences: res.rows[0] || {
      user_id: user.id,
      gym_id: user.gymId,
      push_enabled: false,
      sound_enabled: true,
      events_json: DEFAULT_EVENTS,
    },
  });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  const parsed = prefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preferences payload" }, { status: 400 });
  }

  await query(
    `INSERT INTO notification_preferences (user_id, gym_id)
     VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING`,
    [user.id, user.gymId]
  );

  const currentRes = await query<{
    push_enabled: boolean;
    sound_enabled: boolean;
    events_json: Record<string, boolean>;
  }>(
    `SELECT push_enabled, sound_enabled, events_json FROM notification_preferences WHERE user_id = $1 AND gym_id = $2`,
    [user.id, user.gymId]
  );
  const current = currentRes.rows[0];
  const nextPush = parsed.data.push_enabled ?? current.push_enabled;
  const nextSound = parsed.data.sound_enabled ?? current.sound_enabled;
  const nextEvents = parsed.data.events_json
    ? { ...current.events_json, ...parsed.data.events_json }
    : current.events_json;

  const updated = await query(
    `UPDATE notification_preferences
     SET push_enabled = $1, sound_enabled = $2, events_json = $3::jsonb, updated_at = NOW()
     WHERE user_id = $4 AND gym_id = $5
     RETURNING user_id, gym_id, push_enabled, sound_enabled, events_json`,
    [nextPush, nextSound, JSON.stringify(nextEvents), user.id, user.gymId]
  );

  return NextResponse.json({ preferences: updated.rows[0] });
}
