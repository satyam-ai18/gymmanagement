"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface MemberMeData {
  member: {
    id: number;
    member_code: string;
    full_name: string;
    plan_name: string | null;
    duration_days: number | null;
    expiry_date: string;
    daysLeft: number;
    insideNow: boolean;
    trainer_name: string | null;
    rank: string;
    workout_title: string | null;
    workout_notes: string | null;
    diet_title: string | null;
    diet_meals: string | null;
    gym_name?: string;
  };
  visitDays: number[];
  visitsThisMonth: number;
  payments: Array<{
    id: number;
    amount_cents: number;
    status: string;
    reference_code: string;
    paid_at: string;
    plan_name: string | null;
  }>;
}

export default function MemberDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<MemberMeData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/member/me")
      .then(async (r) => {
        if (r.status === 401) {
          router.push("/login");
          return null;
        }
        const json = await r.json();
        if (!r.ok) {
          setError(json.error || "Could not load member dashboard");
          return null;
        }
        setData(json);
        return json;
      })
      .catch(() => setError("Network error"));
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (error) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <div className="glass-card p-6 max-w-md text-center space-y-3">
          <p className="text-sm text-rose-300">{error}</p>
          <Link href="/login" className="hud-mono text-[var(--acc)] hover:underline block">
            Back to Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center hud-mono">
        Loading your member floor...
      </div>
    );
  }

  const m = data.member;
  const visitSet = new Set(data.visitDays);
  const now = new Date();
  const monthName = now.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const pctUsed = m.duration_days
    ? Math.min(100, Math.max(5, Math.round(((m.duration_days - m.daysLeft) / m.duration_days) * 100)))
    : 15;

  return (
    <div className="relative z-10 max-w-[1000px] mx-auto px-4 sm:px-5 py-6 sm:py-8 pb-16 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="hud-mono text-[var(--acc)]">
            GYMTRIX // {m.gym_name || "Member Floor"}
          </div>
          <h1 className="mt-1 text-[clamp(26px,3.2vw,38px)] font-bold tracking-[-0.02em]">
            Hello, {m.full_name}
          </h1>
          <p className="text-sm text-[var(--mut)]">
            {m.member_code} · {m.gym_name ? `${m.gym_name} · ` : ""}Only your own details appear here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/scan"
            className="bg-[var(--acc)] text-[var(--acc-fg)] rounded-[10px] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.08em]"
          >
            Scan Gate QR (Check In / Out)
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="border border-[var(--line)] rounded-[10px] px-4 py-2.5 text-xs text-[var(--fg)] hover:border-[var(--fg)] cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="glass-card rounded-[12px] p-4 min-w-0">
          <span className="hud-mono">Plan</span>
          <b className="block text-xl sm:text-2xl font-bold mt-1 truncate">{m.plan_name || "—"}</b>
        </div>
        <div className="glass-card rounded-[12px] p-4 min-w-0">
          <span className="hud-mono">Days left</span>
          <b className="block text-xl sm:text-2xl font-bold mt-1 text-[var(--acc)]">{m.daysLeft}</b>
        </div>
        <div className="glass-card rounded-[12px] p-4 min-w-0">
          <span className="hud-mono">Visits this month</span>
          <b className="block text-xl sm:text-2xl font-bold mt-1">{data.visitsThisMonth}</b>
        </div>
        <div className="glass-card rounded-[12px] p-4 min-w-0">
          <span className="hud-mono">Gym now</span>
          <b className="block text-xl sm:text-2xl font-bold mt-1">{m.insideNow ? "Inside" : "Outside"}</b>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-[12px] p-5 space-y-2">
          <h2 className="text-lg font-bold">My plan</h2>
          <div className="flex justify-between text-sm py-2 border-t border-[var(--line)]">
            <span>Plan ends</span>
            <span className="text-[var(--mut)]">{m.expiry_date}</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
            <div className="h-full bg-[var(--acc)]" style={{ width: `${pctUsed}%` }} />
          </div>
          <div className="flex justify-between text-sm py-2 border-t border-[var(--line)]">
            <span>My trainer</span>
            <span className="text-[var(--mut)]">{m.trainer_name || "Unassigned"}</span>
          </div>
          <div className="flex justify-between text-sm py-2 border-t border-[var(--line)]">
            <span>Leaderboard rank</span>
            <span className="text-[var(--acc)] font-bold">{m.rank}</span>
          </div>

          <h2 className="text-lg font-bold pt-3">Payments</h2>
          {data.payments.length === 0 ? (
            <p className="text-xs text-[var(--mut)]">No payments recorded yet.</p>
          ) : (
            data.payments.map((p) => (
              <div
                key={p.id}
                className="flex justify-between text-sm py-2 border-t border-[var(--line)]"
              >
                <span>
                  ₹{Math.round(p.amount_cents / 100).toLocaleString("en-IN")} · {p.plan_name || "Plan"}
                </span>
                <span className="text-[var(--mut)] capitalize">
                  {p.status} · {p.reference_code}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="glass-card rounded-[12px] p-5">
          <h2 className="text-lg font-bold mb-3">My visits · {monthName}</h2>
          <div className="grid grid-cols-7 gap-1.5">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
              <span
                key={d}
                className="aspect-square flex items-center justify-center text-[10px] hud-mono"
              >
                {d}
              </span>
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
              const visited = visitSet.has(dayNum);
              return (
                <span
                  key={dayNum}
                  className={`aspect-square flex items-center justify-center rounded-[8px] text-xs border ${
                    visited
                      ? "bg-[var(--acc)] text-[var(--acc-fg)] border-[var(--acc)] font-bold"
                      : "border-[var(--line)] text-[var(--mut)]"
                  }`}
                >
                  {dayNum}
                </span>
              );
            })}
          </div>
        </div>

        <div className="glass-card rounded-[12px] p-5 space-y-2">
          <h2 className="text-lg font-bold">Today’s workout</h2>
          <p className="text-sm font-medium text-[var(--acc)]">{m.workout_title || "No workout assigned yet"}</p>
          <p className="text-sm text-[var(--mut)] leading-relaxed">
            {m.workout_notes || "Ask your trainer to assign a workout split."}
          </p>
        </div>

        <div className="glass-card rounded-[12px] p-5 space-y-2">
          <h2 className="text-lg font-bold">My diet plan</h2>
          <p className="text-sm font-medium text-[var(--acc)]">{m.diet_title || "No diet plan assigned yet"}</p>
          <p className="text-sm text-[var(--mut)] leading-relaxed">
            {m.diet_meals || "Ask your trainer to assign a daily meal plan."}
          </p>
        </div>
      </div>
    </div>
  );
}
