import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  dispatchGymNotification,
  ensureNotificationScheduler,
  syncScheduledReminders,
} from "@/lib/notifications";
import { z } from "zod";

const announcementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(2).max(800),
  type: z
    .enum(["announcement", "renewal", "expiry", "payment_due", "equipment"])
    .default("announcement"),
  targetUrl: z.string().trim().max(255).optional().default("/dashboard/notifications"),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  ensureNotificationScheduler();

  const [storedRes, unreadRes, expiringRes, pendingPayRes, lowStockRes] = await Promise.all([
    query<{
      id: number;
      type: string;
      title: string;
      message: string;
      target_url: string;
      is_read: boolean;
      created_at: string;
    }>(
      `SELECT id, type, title, message, target_url, is_read, created_at::text
       FROM notifications
       WHERE gym_id = $1 AND (user_id IS NULL OR user_id = $2)
       ORDER BY created_at DESC
       LIMIT 40`,
      [user.gymId, user.id]
    ),
    query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM notifications
       WHERE gym_id = $1 AND (user_id IS NULL OR user_id = $2) AND is_read = FALSE`,
      [user.gymId, user.id]
    ),
    query<{ id: number; full_name: string; member_code: string; expiry_date: string }>(
      `SELECT id, full_name, member_code, expiry_date::text FROM members
       WHERE gym_id = $1 AND status = 'active' AND expiry_date >= CURRENT_DATE AND expiry_date <= (CURRENT_DATE + INTERVAL '7 days')::date
       ORDER BY expiry_date ASC`,
      [user.gymId]
    ),
    query<{ id: number; full_name: string; amount_cents: number; reference_code: string }>(
      `SELECT pay.id, m.full_name, pay.amount_cents, pay.reference_code
       FROM payments pay JOIN members m ON m.id = pay.member_id AND m.gym_id = pay.gym_id
       WHERE pay.gym_id = $1 AND pay.status = 'pending' ORDER BY pay.paid_at DESC`,
      [user.gymId]
    ),
    query<{ id: number; name: string; quantity: number; min_stock: number; condition: string }>(
      `SELECT id, name, quantity, min_stock, condition FROM equipment
       WHERE gym_id = $1 AND (quantity <= min_stock OR condition IN ('needs_maintenance', 'out_of_order'))`,
      [user.gymId]
    ),
  ]);

  return NextResponse.json({
    unreadCount: Number(unreadRes.rows[0]?.count ?? 0),
    notifications: storedRes.rows,
    liveAlerts: {
      expiringMembers: expiringRes.rows,
      pendingPayments: pendingPayRes.rows,
      equipmentAlerts: lowStockRes.rows,
    },
  });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  if (body.action === "sync_reminders") {
    const syncRes = await syncScheduledReminders(user.gymId);
    return NextResponse.json({ ok: true, created: syncRes.created });
  }

  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid notification" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const result = await dispatchGymNotification({
    gymId: user.gymId,
    type: d.type,
    title: d.title,
    message: d.message,
    pushBody: d.message.slice(0, 140),
    targetUrl: d.targetUrl,
  });

  return NextResponse.json({ ok: true, result }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  if (body.markAll) {
    await query(
      `UPDATE notifications SET is_read = TRUE
       WHERE gym_id = $1 AND (user_id IS NULL OR user_id = $2) AND is_read = FALSE`,
      [user.gymId, user.id]
    );
    return NextResponse.json({ ok: true });
  }

  const id = Number(body.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  await query(
    `UPDATE notifications SET is_read = TRUE
     WHERE id = $1 AND gym_id = $2 AND (user_id IS NULL OR user_id = $3)`,
    [id, user.gymId, user.id]
  );
  return NextResponse.json({ ok: true });
}
