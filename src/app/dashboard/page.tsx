"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  IndianRupee,
  Clock,
  CalendarCheck,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BarChart, type ChartPoint } from "@/components/ui/Charts";

interface DashboardData {
  stats: {
    totalMembers: number;
    activeMembers: number;
    frozenMembers: number;
    expiredMembers: number;
    newRegistrations: number;
    expiringSoonCount: number;
    monthlyRevenueCents: number;
    totalRevenueCents: number;
    pendingPaymentsCount: number;
    pendingPaymentsCents: number;
    todayCheckIns: number;
    totalTrainers: number;
    activeTrainers: number;
    onLeaveTrainers: number;
    trainerClients: number;
  };
  expiringSoon: Array<{
    id: number;
    member_code: string;
    full_name: string;
    phone: string;
    expiry_date: string;
    plan_name: string | null;
  }>;
  planBreakdown: Array<{ planName: string; memberCount: number }>;
  recentCheckIns: Array<{
    id: number;
    member_id: number;
    member_code: string;
    full_name: string;
    check_in_at: string;
    method: string;
  }>;
  recentPayments: Array<{
    id: number;
    member_id: number;
    full_name: string;
    plan_name: string | null;
    amount_cents: number;
    payment_method: string;
    status: string;
    reference_code: string;
    paid_at: string;
  }>;
  recentRegistrations: Array<{
    id: number;
    member_code: string;
    full_name: string;
    status: string;
    join_date: string;
    plan_name: string | null;
  }>;
  attendanceSeries: ChartPoint[];
  revenueSeries: ChartPoint[];
}

function formatInr(cents: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load dashboard");
        return r.json();
      })
      .then((json) => setData(json))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 bg-[#111318] rounded-md border border-[var(--line)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-lg glass-card" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-56 rounded-lg glass-card" />
          <div className="h-56 rounded-lg glass-card" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-4 text-sm text-rose-300">
        {error || "Unable to load dashboard metrics."}
      </div>
    );
  }

  const { stats } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description="Real-time club performance, membership health, and daily front-desk metrics."
        actions={
          <>
            <Link
              href="/dashboard/attendance"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md glass-card hover:border-[#2A2E39] text-xs font-medium text-zinc-300 transition"
            >
              Check-In Desk
              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--mut)]" />
            </Link>
            <Link
              href="/dashboard/reports"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md glass-card hover:border-[#2A2E39] text-xs font-medium text-zinc-300 transition"
            >
              Financial Reports
            </Link>
          </>
        }
      />

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label="Active Members"
          value={stats.activeMembers}
          subtext={`${stats.totalMembers} total · ${stats.frozenMembers} frozen`}
          icon={Users}
          highlight="emerald"
        />
        <StatCard
          label="New Registrations (30d)"
          value={stats.newRegistrations}
          subtext={`${stats.expiredMembers} expired accounts`}
          icon={UserPlus}
        />
        <StatCard
          label="Monthly Revenue"
          value={formatInr(stats.monthlyRevenueCents)}
          subtext={`Lifetime: ${formatInr(stats.totalRevenueCents)}`}
          icon={IndianRupee}
        />
        <StatCard
          label="Pending Payments"
          value={formatInr(stats.pendingPaymentsCents)}
          subtext={`${stats.pendingPaymentsCount} open invoices`}
          icon={Clock}
          highlight={stats.pendingPaymentsCount > 0 ? "amber" : "neutral"}
        />
        <StatCard
          label="Today's Attendance"
          value={stats.todayCheckIns}
          subtext={`${stats.activeTrainers}/${stats.totalTrainers} trainers active · ${stats.trainerClients} clients`}
          icon={CalendarCheck}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg glass-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-[var(--fg)]">Revenue Analytics (6 Months)</h2>
              <p className="text-xs text-[var(--mut)]">Collected membership fees in INR</p>
            </div>
            <span className="text-xs font-mono text-[var(--acc)]">
              {formatInr(stats.monthlyRevenueCents)} this mo
            </span>
          </div>
          <BarChart data={data.revenueSeries} unitPrefix="₹" accentColor="#10b981" height={170} />
        </div>

        <div className="rounded-lg glass-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-[var(--fg)]">Attendance Overview (7 Days)</h2>
              <p className="text-xs text-[var(--mut)]">Daily member check-ins</p>
            </div>
            <span className="text-xs font-mono text-[var(--mut)]">
              {stats.todayCheckIns} today
            </span>
          </div>
          <BarChart data={data.attendanceSeries} accentColor="#6366f1" height={170} />
        </div>
      </div>

      {/* Expiry Alerts + Recent Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-medium text-[var(--fg)]">Membership Expiry Alerts (Next 7 Days)</h2>
            </div>
            <Link href="/dashboard/members" className="text-xs text-[var(--mut)] hover:text-[var(--fg)]">
              View all →
            </Link>
          </div>
          {data.expiringSoon.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--mut)]">
              No active memberships expiring in the next 7 days.
            </div>
          ) : (
            <div className="divide-y divide-[#1F222A]">
              {data.expiringSoon.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-[#151820] transition-colors"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/members/${m.id}`}
                      className="text-[13px] font-medium text-[var(--fg)] hover:text-[var(--acc)] truncate block"
                    >
                      {m.full_name}{" "}
                      <span className="text-xs font-mono text-[var(--mut)]">({m.member_code})</span>
                    </Link>
                    <p className="text-xs text-[var(--mut)]">
                      {m.plan_name || "Custom"} · {m.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono text-amber-300">{m.expiry_date}</span>
                    <Link
                      href="/dashboard/payments"
                      className="px-2.5 py-1 rounded-md bg-[#1B1F28] border border-[#262A34] hover:border-emerald-500/40 text-[11px] font-medium text-[var(--fg)]"
                    >
                      Renew
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--fg)]">Recent Registrations</h2>
            <Link href="/dashboard/members" className="text-xs text-[var(--mut)] hover:text-[var(--fg)]">
              Directory →
            </Link>
          </div>
          <div className="divide-y divide-[#1F222A]">
            {data.recentRegistrations.map((r) => (
              <div key={r.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/dashboard/members/${r.id}`}
                    className="text-[13px] font-medium text-[var(--fg)] hover:text-[var(--acc)] truncate block"
                  >
                    {r.full_name}
                  </Link>
                  <p className="text-[11px] text-[var(--mut)]">
                    {r.plan_name || "No plan"} · {r.join_date}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions & Recent Check-ins */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--fg)]">Recent Transactions</h2>
            <Link href="/dashboard/payments" className="text-xs text-[var(--mut)] hover:text-[var(--fg)]">
              Ledger →
            </Link>
          </div>
          <div className="divide-y divide-[#1F222A]">
            {data.recentPayments.map((pay) => (
              <div key={pay.id} className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                <div className="min-w-0">
                  <Link
                    href={`/dashboard/members/${pay.member_id}`}
                    className="font-medium text-[var(--fg)] hover:text-[var(--acc)] truncate block"
                  >
                    {pay.full_name}
                  </Link>
                  <p className="text-[11px] text-[var(--mut)] font-mono">
                    {pay.reference_code} · {pay.payment_method.toUpperCase()} · {pay.plan_name || "Plan"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-medium text-[var(--fg)] tabular-nums">
                    {formatInr(pay.amount_cents)}
                  </p>
                  <p className="text-[10px] text-[var(--mut)] uppercase">{pay.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--fg)]">Latest Check-Ins</h2>
            <Link href="/dashboard/attendance" className="text-xs text-[var(--mut)] hover:text-[var(--fg)]">
              All logs →
            </Link>
          </div>
          <div className="divide-y divide-[#1F222A]">
            {data.recentCheckIns.map((log) => (
              <div key={log.id} className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                <div>
                  <Link
                    href={`/dashboard/members/${log.member_id}`}
                    className="font-medium text-[var(--fg)] hover:text-[var(--acc)]"
                  >
                    {log.full_name}
                  </Link>
                  <p className="text-[11px] text-[var(--mut)] font-mono">
                    {log.member_code} · {log.method.toUpperCase()}
                  </p>
                </div>
                <span className="text-xs font-mono text-[var(--mut)]">
                  {new Date(log.check_in_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
