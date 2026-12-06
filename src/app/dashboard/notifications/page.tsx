"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Plus,
  Check,
  CheckCheck,
  AlertTriangle,
  CreditCard,
  Wrench,
  Smartphone,
  Volume2,
  Send,
  Trash2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import {
  detectDeviceLabel,
  isIosNeedsInstall,
  isPushSupported,
  playNotificationChime,
  urlBase64ToUint8Array,
} from "@/lib/pushClient";

interface NotificationsPayload {
  unreadCount: number;
  notifications: Array<{
    id: number;
    type: string;
    title: string;
    message: string;
    target_url: string;
    is_read: boolean;
    created_at: string;
  }>;
  liveAlerts: {
    expiringMembers: Array<{ id: number; full_name: string; member_code: string; expiry_date: string }>;
    pendingPayments: Array<{ id: number; full_name: string; amount_cents: number; reference_code: string }>;
    equipmentAlerts: Array<{ id: number; name: string; quantity: number; min_stock: number; condition: string }>;
  };
}

interface PushPrefs {
  push_enabled: boolean;
  sound_enabled: boolean;
  events_json: Record<string, boolean>;
}

interface PushSub {
  id: number;
  endpoint: string;
  device_label: string;
  is_active: boolean;
  created_at: string;
}

const EVENT_LABELS: Array<{ key: string; label: string }> = [
  { key: "registration", label: "New Member Registrations" },
  { key: "expiry", label: "Membership Expiry Reminders" },
  { key: "renewal", label: "Membership Renewals" },
  { key: "payment_received", label: "Payments Received" },
  { key: "payment_due", label: "Pending Payment Reminders" },
  { key: "attendance", label: "Attendance Check-ins" },
  { key: "trainer_schedule", label: "Trainer Schedule Changes" },
  { key: "announcement", label: "Gym Announcements" },
];

export default function NotificationsPage() {
  const router = useRouter();
  const [data, setData] = useState<NotificationsPayload | null>(null);
  const [prefs, setPrefs] = useState<PushPrefs | null>(null);
  const [subs, setSubs] = useState<PushSub[]>([]);
  const [permState, setPermState] = useState<NotificationPermission | "unsupported">("default");
  const [iosInstallHint, setIosInstallHint] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [busyPush, setBusyPush] = useState(false);

  async function loadAll() {
    const [nRes, pRes, sRes] = await Promise.all([
      fetch("/api/notifications"),
      fetch("/api/push/preferences"),
      fetch("/api/push/subscriptions"),
    ]);
    if (nRes.ok) {
      setData(await nRes.json());
      window.dispatchEvent(new Event("gymos:notifications-updated"));
    }
    if (pRes.ok) setPrefs((await pRes.json()).preferences);
    if (sRes.ok) setSubs((await sRes.json()).subscriptions || []);
  }

  useEffect(() => {
    if (!isPushSupported()) {
      setPermState("unsupported");
    } else {
      setPermState(Notification.permission);
    }
    setIosInstallHint(isIosNeedsInstall());
    loadAll();
  }, []);

  async function enablePush() {
    if (!isPushSupported()) {
      setStatusMsg("Web Push is not supported in this browser.");
      return;
    }
    if (Notification.permission === "denied") {
      setPermState("denied");
      return;
    }

    setBusyPush(true);
    setStatusMsg("");
    try {
      const permission = await Notification.requestPermission();
      setPermState(permission);
      if (permission !== "granted") {
        setStatusMsg("Notification permission was not granted.");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const keyRes = await fetch("/api/push/vapid-key");
      if (!keyRes.ok) {
        setStatusMsg("Server VAPID public key is not configured.");
        return;
      }
      const { publicKey } = await keyRes.json();

      const existingSub = await reg.pushManager.getSubscription();
      const subscription =
        existingSub ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      const jsonSub = subscription.toJSON();
      const saveRes = await fetch("/api/push/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: jsonSub.endpoint,
          keys: jsonSub.keys,
          deviceLabel: detectDeviceLabel(),
        }),
      });

      if (!saveRes.ok) {
        setStatusMsg("Failed to register device subscription.");
        return;
      }

      setStatusMsg("Push notifications enabled for this device.");
      if (prefs?.sound_enabled) playNotificationChime();
      await loadAll();
    } catch {
      setStatusMsg("Could not register push subscription (HTTPS or localhost required).");
    } finally {
      setBusyPush(false);
    }
  }

  async function disablePushForDevice(subId: number, endpoint: string) {
    if (isPushSupported()) {
      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const active = await reg?.pushManager.getSubscription();
        if (active && active.endpoint === endpoint) {
          await active.unsubscribe();
        }
      } catch {
        // Ignore browser unsubscribe errors
      }
    }
    await fetch(`/api/push/subscriptions?id=${subId}`, { method: "DELETE" });
    setStatusMsg("Device removed from push notifications.");
    loadAll();
  }

  async function updatePrefs(patch: Partial<PushPrefs>) {
    const res = await fetch("/api/push/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setPrefs((await res.json()).preferences);
    }
  }

  async function sendTestNotification() {
    setStatusMsg("");
    const res = await fetch("/api/push/test", { method: "POST" });
    if (res.ok) {
      const json = await res.json();
      if (prefs?.sound_enabled) playNotificationChime();
      setStatusMsg(
        `Test notification created (Push sent: ${json.result?.sent ?? 0}, failed: ${json.result?.failed ?? 0}).`
      );
      loadAll();
    }
  }

  async function syncReminders() {
    const res = await fetch("/api/notifications/sync", { method: "POST" });
    if (res.ok) {
      const json = await res.json();
      setStatusMsg(`Synced reminders: ${json.created} new alert(s) generated.`);
      loadAll();
    }
  }

  async function postAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, message, type: "announcement" }),
    });
    if (res.ok) {
      setShowModal(false);
      setTitle("");
      setMessage("");
      loadAll();
    }
  }

  async function markRead(id: number, targetUrl?: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (targetUrl && targetUrl !== "/dashboard/notifications") {
      router.push(targetUrl);
    } else {
      loadAll();
    }
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    loadAll();
  }

  if (!data) {
    return <div className="h-64 rounded-lg glass-card animate-pulse" />;
  }

  const { liveAlerts, notifications, unreadCount } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center & Web Push"
        description={`${unreadCount} unread notification(s) · Self-hosted VAPID Web Push (Zero paid services)`}
        actions={
          <>
            <button
              onClick={syncReminders}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md glass-card hover:border-[#2A2E39] text-xs font-medium text-[var(--fg)] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Reminders
            </button>
            <button
              onClick={sendTestNotification}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md glass-card hover:border-emerald-500/40 text-xs font-medium text-[var(--acc)] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Test Push
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Announcement
            </button>
          </>
        }
      />

      {statusMsg && (
        <div className="px-3.5 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Custom Pre-Permission Explanation & Browser Compatibility Banner */}
      <div className="rounded-lg glass-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--fg)] flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[var(--acc)]" />
              Desktop &amp; Mobile Push Notifications
            </h2>
            <p className="text-xs text-[var(--mut)] max-w-2xl">
              Receive instant OS-level alerts for member check-ins, payments, expiry reminders, and
              club announcements—even when the GymOS tab is closed (requires HTTPS or localhost).
            </p>
            {iosInstallHint && (
              <p className="text-xs text-amber-300">
                iOS / iPadOS detected: Tap Share → &quot;Add to Home Screen&quot; and open GymOS as
                an installed PWA to enable push notifications.
              </p>
            )}
          </div>

          <div className="shrink-0">
            {permState === "unsupported" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md glass-card text-xs text-[var(--mut)]">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                Push unsupported in this browser (In-app alerts active)
              </span>
            ) : permState === "denied" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                <ShieldAlert className="w-3.5 h-3.5" />
                Blocked in browser settings (Enable manually in site permissions)
              </span>
            ) : (
              <button
                onClick={enablePush}
                disabled={busyPush}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs disabled:opacity-50 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                {busyPush
                  ? "Registering..."
                  : permState === "granted"
                    ? "Register This Device"
                    : "Enable Notifications"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Automated Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-lg glass-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              Expiry Reminders ({liveAlerts.expiringMembers.length})
            </span>
            <Link href="/dashboard/members" className="text-[11px] text-[var(--mut)] hover:text-[var(--fg)]">
              Members →
            </Link>
          </div>
          {liveAlerts.expiringMembers.length === 0 ? (
            <p className="text-xs text-[var(--mut)]">No memberships expiring within 7 days.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {liveAlerts.expiringMembers.map((m) => (
                <li key={m.id} className="flex justify-between text-zinc-300">
                  <Link href={`/dashboard/members/${m.id}`} className="hover:text-[var(--acc)]">
                    {m.full_name} ({m.member_code})
                  </Link>
                  <span className="font-mono text-amber-300">{m.expiry_date}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg glass-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg)]">
              <CreditCard className="w-3.5 h-3.5 text-[var(--acc)]" />
              Pending Dues ({liveAlerts.pendingPayments.length})
            </span>
            <Link href="/dashboard/payments" className="text-[11px] text-[var(--mut)] hover:text-[var(--fg)]">
              Payments →
            </Link>
          </div>
          {liveAlerts.pendingPayments.length === 0 ? (
            <p className="text-xs text-[var(--mut)]">All invoices are settled.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {liveAlerts.pendingPayments.map((p) => (
                <li key={p.id} className="flex justify-between text-zinc-300">
                  <span>{p.full_name} ({p.reference_code})</span>
                  <span className="font-mono text-amber-300">₹{Math.round(p.amount_cents / 100)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg glass-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg)]">
              <Wrench className="w-3.5 h-3.5 text-rose-400" />
              Equipment Alerts ({liveAlerts.equipmentAlerts.length})
            </span>
            <Link href="/dashboard/equipment" className="text-[11px] text-[var(--mut)] hover:text-[var(--fg)]">
              Inventory →
            </Link>
          </div>
          {liveAlerts.equipmentAlerts.length === 0 ? (
            <p className="text-xs text-[var(--mut)]">All equipment stocked and healthy.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {liveAlerts.equipmentAlerts.map((e) => (
                <li key={e.id} className="flex justify-between text-zinc-300">
                  <span>{e.name}</span>
                  <span className="font-mono text-rose-300">
                    qty {e.quantity}/{e.min_stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Main Split: Notification History + Preferences & Registered Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--acc)]" />
              <h2 className="text-sm font-medium text-[var(--fg)]">Notification History</h2>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs text-[var(--acc)] hover:text-emerald-300 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all as read
              </button>
            )}
          </div>
          <div className="divide-y divide-[#1F222A]">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-[var(--mut)]">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 flex items-start justify-between gap-4 hover:bg-[#151820] transition ${
                    n.is_read ? "opacity-60" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => markRead(n.id, n.target_url)}
                    className="text-left space-y-0.5 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded glass-card text-[var(--mut)]">
                        {n.type}
                      </span>
                      <p className="text-[13px] font-medium text-[var(--fg)]">{n.title}</p>
                    </div>
                    <p className="text-xs text-[var(--mut)]">{n.message}</p>
                  </button>
                  {!n.is_read && (
                    <button
                      onClick={() => markRead(n.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1B1F28] text-[11px] text-zinc-300 hover:text-[var(--acc)] shrink-0 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Preferences & Devices */}
        <div className="space-y-4">
          <div className="rounded-lg glass-card p-4 space-y-3">
            <h2 className="text-sm font-medium text-[var(--fg)]">Notification Preferences</h2>
            {prefs && (
              <div className="space-y-2.5 text-xs">
                <label className="flex items-center justify-between text-[var(--fg)] cursor-pointer">
                  <span>Enable Push Delivery</span>
                  <input
                    type="checkbox"
                    checked={prefs.push_enabled}
                    onChange={(e) => updatePrefs({ push_enabled: e.target.checked })}
                    className="accent-emerald-500"
                  />
                </label>
                <label className="flex items-center justify-between text-[var(--fg)] cursor-pointer pb-2 border-b border-[var(--line)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[var(--mut)]" />
                    Notification Sound
                  </span>
                  <input
                    type="checkbox"
                    checked={prefs.sound_enabled}
                    onChange={(e) => updatePrefs({ sound_enabled: e.target.checked })}
                    className="accent-emerald-500"
                  />
                </label>
                {EVENT_LABELS.map((ev) => (
                  <label
                    key={ev.key}
                    className="flex items-center justify-between text-[var(--mut)] cursor-pointer"
                  >
                    <span>{ev.label}</span>
                    <input
                      type="checkbox"
                      checked={prefs.events_json?.[ev.key] !== false}
                      onChange={(e) =>
                        updatePrefs({
                          events_json: { [ev.key]: e.target.checked },
                        })
                      }
                      className="accent-emerald-500"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg glass-card p-4 space-y-3">
            <h2 className="text-sm font-medium text-[var(--fg)]">
              Registered Devices ({subs.length})
            </h2>
            {subs.length === 0 ? (
              <p className="text-xs text-[var(--mut)]">No push devices registered yet.</p>
            ) : (
              <ul className="space-y-2">
                {subs.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 text-xs bg-[#0B0C0F] border border-[var(--line)] rounded-md px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[var(--fg)] font-medium truncate">{s.device_label}</p>
                      <p className="text-[10px] text-[var(--mut)] font-mono truncate">{s.endpoint}</p>
                    </div>
                    <button
                      onClick={() => disablePushForDevice(s.id, s.endpoint)}
                      title="Remove device"
                      className="p-1 rounded text-[var(--mut)] hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Post Club Announcement" maxWidth="max-w-md">
        <form onSubmit={postAnnouncement} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Holiday Timing Notice"
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Message *</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-3.5 py-1.5 rounded-md text-xs bg-[#1B1F28] text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-zinc-950"
            >
              Publish &amp; Push
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
