"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart } from "@/components/ui/Charts";

type Section = "Overview" | "Gyms" | "Platform plans" | "Payments" | "Security";
const SECTIONS: Section[] = ["Overview", "Gyms", "Platform plans", "Payments", "Security"];

interface OverviewStats {
  totalGyms: number;
  activeGyms: number;
  suspendedGyms: number;
  mrrCents: number;
  newGymsThisWeek: number;
}

interface GymRow {
  id: number;
  slug: string;
  name: string;
  city: string;
  status: "active" | "suspended" | "pending";
  plan_name: string | null;
  member_count: string;
}

interface PlanRow {
  id: number;
  slug: string;
  name: string;
  price_cents: number;
  max_members: number;
}

interface SubRow {
  id: number;
  gym_name: string;
  plan_name: string;
  amount_cents: number;
  status: string;
  current_period_end: string;
}

interface AuditRow {
  id: number;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string;
  ip_address: string;
  created_at: string;
}

export default function SuperAdminPage() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Overview");
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [signups, setSignups] = useState<Array<{ label: string; value: number }>>([]);
  const [gyms, setGyms] = useState<GymRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [controls, setControls] = useState<string[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [busyGymId, setBusyGymId] = useState<number | null>(null);

  const loadSection = useCallback(async (sec: Section) => {
    if (sec === "Overview") {
      const r = await fetch("/api/superadmin/overview");
      if (r.ok) {
        const d = await r.json();
        setStats(d.stats);
        setSignups(d.monthlySignups || []);
      }
    } else if (sec === "Gyms") {
      const r = await fetch("/api/superadmin/gyms");
      if (r.ok) setGyms((await r.json()).gyms || []);
    } else if (sec === "Platform plans") {
      const r = await fetch("/api/superadmin/plans");
      if (r.ok) setPlans((await r.json()).plans || []);
    } else if (sec === "Payments") {
      const r = await fetch("/api/superadmin/payments");
      if (r.ok) setSubs((await r.json()).subscriptions || []);
    } else if (sec === "Security") {
      const r = await fetch("/api/superadmin/security");
      if (r.ok) {
        const d = await r.json();
        setControls(d.controls || []);
        setAuditLogs(d.auditLogs || []);
      }
    }
  }, []);

  useEffect(() => {
    loadSection(section);
  }, [section, loadSection]);

  async function toggleGymStatus(gym: GymRow) {
    setBusyGymId(gym.id);
    const nextStatus = gym.status === "active" ? "suspended" : "active";
    try {
      const res = await fetch("/api/superadmin/gyms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: gym.id, status: nextStatus }),
      });
      if (res.ok) {
        await loadSection("Gyms");
      }
    } finally {
      setBusyGymId(null);
    }
  }

  async function handleSignOut() {
    await fetch("/api/superadmin/auth/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col min-[801px]:flex-row relative z-20">
      <aside className="w-full min-[801px]:w-[250px] shrink-0 bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-[12px] border-b min-[801px]:border-b-0 min-[801px]:border-r border-[var(--line)] p-4 min-[801px]:p-5 flex min-[801px]:flex-col gap-2 overflow-auto">
        <div className="font-bold tracking-[0.2em] text-xs uppercase text-[var(--fg)]">GYMOS</div>
        <div className="hud-mono">Super admin</div>
        <nav className="flex min-[801px]:flex-col gap-1 my-2 min-[801px]:my-4 flex-wrap">
          {SECTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSection(s)}
              className={`text-left px-[10px] py-[9px] text-[14px] cursor-pointer transition-colors ${
                section === s
                  ? "text-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_10%,transparent)]"
                  : "text-[var(--mut)] hover:text-[var(--fg)]"
              }`}
            >
              {s}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleSignOut}
          className="min-[801px]:mt-auto border border-[var(--line)] hover:border-[var(--fg)] text-[var(--fg)] px-4 py-2.5 hud-mono cursor-pointer"
        >
          Sign out
        </button>
      </aside>

      <main className="flex-1 min-w-0 overflow-auto p-5 min-[801px]:p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-[28px] font-bold">{section}</h1>
        </div>

        {section === "Overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="glass-card p-[18px]">
                <b className="block text-[30px] text-[var(--acc)]">{stats?.totalGyms ?? 0}</b>
                <span className="hud-mono">Gyms</span>
              </div>
              <div className="glass-card p-[18px]">
                <b className="block text-[30px] text-[var(--acc)]">{stats?.activeGyms ?? 0}</b>
                <span className="hud-mono">Active</span>
              </div>
              <div className="glass-card p-[18px]">
                <b className="block text-[30px] text-[var(--acc)]">
                  ₹{Math.round((stats?.mrrCents ?? 0) / 100).toLocaleString("en-IN")}
                </b>
                <span className="hud-mono">Platform MRR</span>
              </div>
              <div className="glass-card p-[18px]">
                <b className="block text-[30px] text-[var(--acc)]">
                  {stats?.newGymsThisWeek ?? 0}
                </b>
                <span className="hud-mono">New gyms this week</span>
              </div>
            </div>

            <div className="glass-card p-[18px]">
              <span className="hud-mono block mb-3">New gyms // 6 months</span>
              <BarChart data={signups} height={150} />
            </div>
          </div>
        )}

        {section === "Gyms" && (
          <div className="space-y-3">
            <div className="glass-card p-[18px] overflow-x-auto">
              <div className="grid grid-cols-[1.4fr_1fr_90px_90px_110px] gap-2 pb-3 hud-mono">
                <span>Gym</span>
                <span>City</span>
                <span>Plan</span>
                <span>Status</span>
                <span />
              </div>
              {gyms.map((g) => (
                <div
                  key={g.id}
                  className="grid grid-cols-[1.4fr_1fr_90px_90px_110px] gap-2 py-3 border-t border-[var(--line)] items-center text-sm"
                >
                  <span className="font-medium">
                    {g.name} <span className="hud-mono ml-1">({g.member_count}m)</span>
                  </span>
                  <span className="text-[var(--mut)]">{g.city || "—"}</span>
                  <span className="hud-mono">{g.plan_name || "Pro"}</span>
                  <span className="hud-mono text-[var(--acc)]">{g.status}</span>
                  <button
                    type="button"
                    disabled={busyGymId === g.id}
                    onClick={() => toggleGymStatus(g)}
                    className="border border-[var(--line)] hover:border-[var(--acc)] px-2.5 py-1.5 text-xs cursor-pointer disabled:opacity-50"
                  >
                    {g.status === "active" ? "Suspend" : "Activate"}
                  </button>
                </div>
              ))}
            </div>
            <p className="hud-mono">You can suspend any gym. A suspended gym cannot sign in.</p>
          </div>
        )}

        {section === "Platform plans" && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--mut)]">
              These are the prices gyms pay you. You set them.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {plans.map((p) => (
                <div key={p.id} className="glass-card p-[18px] space-y-2">
                  <span className="hud-mono">{p.name}</span>
                  <b className="block text-[30px] text-[var(--acc)]">
                    ₹{Math.round(p.price_cents / 100).toLocaleString("en-IN")}
                  </b>
                  <span className="text-xs text-[var(--mut)]">
                    {p.max_members >= 99999 ? "Unlimited members" : `Up to ${p.max_members} members`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "Payments" && (
          <div className="glass-card p-[18px]">
            {subs.map((s, idx) => (
              <div
                key={s.id}
                className={`grid grid-cols-[1fr_100px_90px_90px] gap-2 py-3 items-center text-sm ${
                  idx > 0 ? "border-t border-[var(--line)]" : ""
                }`}
              >
                <span>{s.gym_name}</span>
                <span className="hud-mono">{s.plan_name}</span>
                <span className="hud-mono">{s.status}</span>
                <b className="text-[var(--acc)] text-right">
                  ₹{Math.round(s.amount_cents / 100).toLocaleString("en-IN")}
                </b>
              </div>
            ))}
          </div>
        )}

        {section === "Security" && (
          <div className="space-y-4">
            <div className="glass-card p-[18px]">
              <span className="hud-mono block mb-3">How your admin account is protected</span>
              {controls.map((c) => (
                <div key={c} className="py-1.5 text-sm">
                  <span className="text-[var(--acc)] mr-2">✓</span>
                  {c}
                </div>
              ))}
            </div>

            <div className="glass-card p-[18px]">
              <span className="hud-mono block mb-3">Recent audit logs</span>
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-2 border-t border-[var(--line)] flex flex-wrap justify-between gap-2 text-xs"
                >
                  <span>
                    <b className="text-[var(--acc)]">{log.action}</b> · {log.actor_email || "system"}
                    {log.target_type ? ` (${log.target_type}#${log.target_id})` : ""}
                  </span>
                  <span className="hud-mono">
                    {log.ip_address} · {log.created_at.slice(0, 19)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
