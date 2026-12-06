import { setVapidDetails, sendNotification } from "web-push";
import { query } from "@/lib/db";

export type NotificationEventType =
  | "registration"
  | "expiry"
  | "renewal"
  | "payment_received"
  | "payment_due"
  | "attendance"
  | "trainer_schedule"
  | "announcement"
  | "equipment";

let vapidInitialized = false;

function ensureVapidConfigured(): boolean {
  if (vapidInitialized) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:admin@gymos.local";
  if (!pub || !priv) return false;
  setVapidDetails(subject, pub, priv);
  vapidInitialized = true;
  return true;
}

export function sanitizeTargetUrl(url?: string | null): string {
  if (!url) return "/dashboard/notifications";
  const trimmed = url.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard/notifications";
  }
  return trimmed;
}

export async function dispatchGymNotification(input: {
  gymId: number;
  userId?: number | null;
  type: NotificationEventType;
  title: string;
  message: string;
  pushBody?: string;
  targetUrl?: string;
  dedupeKey?: string | null;
}): Promise<{ notificationId: number | null; deduplicated: boolean; sent: number; failed: number }> {
  const safeUrl = sanitizeTargetUrl(input.targetUrl);
  const dedupeKey = input.dedupeKey?.trim() || null;

  let notificationId: number | null = null;
  if (dedupeKey) {
    const res = await query<{ id: number }>(
      `INSERT INTO notifications (gym_id, user_id, type, title, message, target_url, dedupe_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (gym_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
       RETURNING id`,
      [
        input.gymId,
        input.userId ?? null,
        input.type,
        input.title,
        input.message,
        safeUrl,
        dedupeKey,
      ]
    );
    if (res.rows.length === 0) {
      return { notificationId: null, deduplicated: true, sent: 0, failed: 0 };
    }
    notificationId = res.rows[0].id;
  } else {
    const res = await query<{ id: number }>(
      `INSERT INTO notifications (gym_id, user_id, type, title, message, target_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [input.gymId, input.userId ?? null, input.type, input.title, input.message, safeUrl]
    );
    notificationId = res.rows[0].id;
  }

  if (!ensureVapidConfigured()) {
    return { notificationId, deduplicated: false, sent: 0, failed: 0 };
  }

  // Fetch active subscriptions strictly scoped to gymId (and userId if targeted)
  const subsRes = await query<{
    id: number;
    user_id: number;
    endpoint: string;
    p256dh: string;
    auth: string;
    push_enabled: boolean | null;
    events_json: Record<string, boolean> | null;
  }>(
    `SELECT s.id, s.user_id, s.endpoint, s.p256dh, s.auth,
            p.push_enabled, p.events_json
     FROM push_subscriptions s
     LEFT JOIN notification_preferences p
       ON p.user_id = s.user_id AND p.gym_id = s.gym_id
     WHERE s.gym_id = $1
       AND s.is_active = TRUE
       AND ($2::int IS NULL OR s.user_id = $2)`,
    [input.gymId, input.userId ?? null]
  );

  let sent = 0;
  let failed = 0;
  const payload = JSON.stringify({
    title: input.title,
    body: input.pushBody || input.message,
    url: safeUrl,
    tag: dedupeKey || `gymos-${input.type}-${notificationId}`,
    icon: "/assets/icons/gymos-mark.svg",
  });

  for (const sub of subsRes.rows) {
    if (sub.push_enabled === false) continue;
    if (sub.events_json && sub.events_json[input.type] === false) continue;

    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payload
      );
      sent++;
      await query(
        `UPDATE push_subscriptions SET last_used_at = NOW() WHERE id = $1`,
        [sub.id]
      );
      await query(
        `INSERT INTO notification_delivery_logs (notification_id, subscription_id, gym_id, status, http_status)
         VALUES ($1, $2, $3, 'sent', 201)`,
        [notificationId, sub.id, input.gymId]
      );
    } catch (err: unknown) {
      failed++;
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode: number }).statusCode)
          : 500;
      const errMsg = err instanceof Error ? err.message.slice(0, 300) : "Push failed";

      if (statusCode === 404 || statusCode === 410) {
        await query(`DELETE FROM push_subscriptions WHERE id = $1 AND gym_id = $2`, [
          sub.id,
          input.gymId,
        ]);
        await query(
          `INSERT INTO notification_delivery_logs (notification_id, subscription_id, gym_id, status, http_status, error_message)
           VALUES ($1, NULL, $2, 'expired_removed', $3, $4)`,
          [notificationId, input.gymId, statusCode, errMsg]
        );
      } else {
        await query(
          `INSERT INTO notification_delivery_logs (notification_id, subscription_id, gym_id, status, http_status, error_message)
           VALUES ($1, $2, $3, 'failed', $4, $5)`,
          [notificationId, sub.id, input.gymId, statusCode, errMsg]
        );
      }
    }
  }

  return { notificationId, deduplicated: false, sent, failed };
}

export async function syncScheduledReminders(gymId: number): Promise<{ created: number }> {
  let created = 0;
  const expiring = await query<{ id: number; member_code: string; expiry_date: string }>(
    `SELECT id, member_code, expiry_date::text
     FROM members
     WHERE gym_id = $1
       AND status = 'active'
       AND expiry_date >= CURRENT_DATE
       AND expiry_date <= (CURRENT_DATE + INTERVAL '7 days')::date`,
    [gymId]
  );

  for (const m of expiring.rows) {
    const res = await dispatchGymNotification({
      gymId,
      type: "expiry",
      title: "Membership Expiring Soon",
      message: `Member ${m.member_code} membership expires on ${m.expiry_date}.`,
      pushBody: `A club membership (${m.member_code}) is expiring within 7 days.`,
      targetUrl: `/dashboard/members/${m.id}`,
      dedupeKey: `expiry:${m.id}:${m.expiry_date}`,
    });
    if (!res.deduplicated) created++;
  }

  const today = new Date().toISOString().slice(0, 10);
  const pending = await query<{ id: number; reference_code: string }>(
    `SELECT id, reference_code FROM payments WHERE gym_id = $1 AND status = 'pending'`,
    [gymId]
  );
  for (const p of pending.rows) {
    const res = await dispatchGymNotification({
      gymId,
      type: "payment_due",
      title: "Pending Payment Reminder",
      message: `Invoice ${p.reference_code} is awaiting settlement.`,
      pushBody: `Pending invoice ${p.reference_code} requires follow-up.`,
      targetUrl: `/dashboard/payments`,
      dedupeKey: `due:${p.id}:${today}`,
    });
    if (!res.deduplicated) created++;
  }

  return { created };
}

declare global {
  var __gymosNotifScheduler: ReturnType<typeof setInterval> | undefined;
}

export function ensureNotificationScheduler(): void {
  if (process.env.VITEST || globalThis.__gymosNotifScheduler) return;
  const runSync = async () => {
    try {
      const gyms = await query<{ id: number }>("SELECT id FROM gyms WHERE status = 'active'");
      for (const g of gyms.rows) {
        await syncScheduledReminders(g.id);
      }
    } catch {
      // Ignore transient startup errors
    }
  };
  globalThis.__gymosNotifScheduler = setInterval(runSync, 6 * 60 * 60 * 1000);
}
