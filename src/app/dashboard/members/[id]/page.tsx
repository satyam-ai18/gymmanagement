"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Phone, Calendar, Award, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface MemberProfile {
  member: {
    id: number;
    member_code: string;
    full_name: string;
    email: string;
    phone: string;
    gender: string;
    plan_name: string | null;
    plan_price_cents: number | null;
    trainer_id: number | null;
    workout_plan_id: number | null;
    diet_plan_id: number | null;
    trainer_name: string | null;
    workout_title: string | null;
    diet_title: string | null;
    status: string;
    join_date: string;
    expiry_date: string;
    notes: string;
  };
  payments: Array<{
    id: number;
    amount_cents: number;
    payment_method: string;
    status: string;
    reference_code: string;
    paid_at: string;
    plan_name: string | null;
  }>;
  attendance: Array<{
    id: number;
    check_in_at: string;
    check_out_at: string | null;
    method: string;
  }>;
}

export default function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<MemberProfile | null>(null);
  const [trainers, setTrainers] = useState<Array<{ id: number; full_name: string }>>([]);
  const [workouts, setWorkouts] = useState<Array<{ id: number; title: string }>>([]);
  const [diets, setDiets] = useState<Array<{ id: number; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  async function load() {
    setLoading(true);
    const [mRes, tRes, wRes, dRes] = await Promise.all([
      fetch(`/api/members/${id}`),
      fetch("/api/trainers"),
      fetch("/api/workouts"),
      fetch("/api/diets"),
    ]);
    if (mRes.ok) setData(await mRes.json());
    if (tRes.ok) setTrainers((await tRes.json()).trainers || []);
    if (wRes.ok) setWorkouts((await wRes.json()).workouts || []);
    if (dRes.ok) setDiets((await dRes.json()).diets || []);
    setLoading(false);
  }

  async function assignPlan(field: "trainer_id" | "workout_plan_id" | "diet_plan_id", value: string) {
    const res = await fetch(`/api/members/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value ? Number(value) : null }),
    });
    if (res.ok) {
      setToast("Assignment updated.");
      load();
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function quickCheckIn() {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: Number(id), action: "check_in", method: "desk" }),
    });
    if (res.ok) {
      setToast("Checked in successfully.");
      load();
    }
  }

  if (loading) {
    return <div className="h-64 rounded-lg glass-card animate-pulse" />;
  }

  if (!data?.member) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/members" className="text-xs text-[var(--mut)] hover:text-[var(--fg)]">
          ← Back to Member Directory
        </Link>
        <div className="rounded-lg glass-card p-6 text-sm text-[var(--mut)]">
          Member not found.
        </div>
      </div>
    );
  }

  const { member, payments, attendance } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/members"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--mut)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Directory
        </Link>
      </div>

      <PageHeader
        title={`${member.full_name} (${member.member_code})`}
        description={member.notes || "Member profile, billing history, and attendance logs."}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={member.status} />
            <button
              onClick={quickCheckIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] text-xs font-semibold cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Check In Now
            </button>
          </div>
        }
      />

      {toast && (
        <div className="px-3.5 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
          {toast}
        </div>
      )}

      {/* Profile Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg glass-card p-4 space-y-2.5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--mut)]">
            Contact Details
          </h2>
          <div className="space-y-1.5 text-[13px]">
            <p className="flex items-center gap-2 text-[var(--fg)]">
              <Mail className="w-3.5 h-3.5 text-[var(--mut)]" />
              {member.email}
            </p>
            <p className="flex items-center gap-2 text-[var(--fg)] tabular-nums">
              <Phone className="w-3.5 h-3.5 text-[var(--mut)]" />
              {member.phone}
            </p>
          </div>
        </div>

        <div className="rounded-lg glass-card p-4 space-y-2.5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--mut)]">
            Membership Plan
          </h2>
          <div className="space-y-1.5 text-[13px]">
            <p className="flex items-center gap-2 text-[var(--fg)] font-medium">
              <Award className="w-3.5 h-3.5 text-[var(--acc)]" />
              {member.plan_name || "Unassigned"}
            </p>
            <p className="text-xs text-[var(--mut)] font-mono">
              Joined: {member.join_date.slice(0, 10)}
            </p>
          </div>
        </div>

        <div className="rounded-lg glass-card p-4 space-y-2.5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--mut)]">
            Validity &amp; Visits
          </h2>
          <div className="space-y-1.5 text-[13px]">
            <p className="flex items-center gap-2 text-[var(--fg)] font-mono">
              <Calendar className="w-3.5 h-3.5 text-[var(--mut)]" />
              Expires: {member.expiry_date.slice(0, 10)}
            </p>
            <p className="text-xs text-[var(--mut)]">{attendance.length} recorded visits</p>
          </div>
        </div>
      </div>

      {/* Coaching Assignments (Trainer, Workout, Diet) */}
      <div className="rounded-lg glass-card p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="text-[11px] font-medium uppercase tracking-wider text-[var(--mut)]">
            Assigned Trainer
          </label>
          <select
            value={member.trainer_id ?? ""}
            onChange={(e) => assignPlan("trainer_id", e.target.value)}
            className="mt-1.5 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
          >
            <option value="">Unassigned</option>
            {trainers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium uppercase tracking-wider text-[var(--mut)]">
            Workout Plan
          </label>
          <select
            value={member.workout_plan_id ?? ""}
            onChange={(e) => assignPlan("workout_plan_id", e.target.value)}
            className="mt-1.5 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
          >
            <option value="">Unassigned</option>
            {workouts.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium uppercase tracking-wider text-[var(--mut)]">
            Diet Plan
          </label>
          <select
            value={member.diet_plan_id ?? ""}
            onChange={(e) => assignPlan("diet_plan_id", e.target.value)}
            className="mt-1.5 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
          >
            <option value="">Unassigned</option>
            {diets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Payment History & Attendance History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)]">
            <h2 className="text-sm font-medium text-[var(--fg)]">Payment History</h2>
          </div>
          {payments.length === 0 ? (
            <p className="p-6 text-center text-xs text-[var(--mut)]">No payments recorded.</p>
          ) : (
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
                <tr>
                  <th className="px-4 py-2">Ref</th>
                  <th className="px-4 py-2">Plan</th>
                  <th className="px-4 py-2">Amount</th>
                  <th className="px-4 py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F222A]">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-xs text-[var(--mut)]">{p.reference_code}</td>
                    <td className="px-4 py-2.5 text-zinc-300">{p.plan_name || "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-[var(--acc)] tabular-nums">
                      ₹{Math.round(p.amount_cents / 100).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--mut)]">
                      {new Date(p.paid_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-lg glass-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--line)]">
            <h2 className="text-sm font-medium text-[var(--fg)]">Attendance History</h2>
          </div>
          {attendance.length === 0 ? (
            <p className="p-6 text-center text-xs text-[var(--mut)]">No check-ins recorded.</p>
          ) : (
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
                <tr>
                  <th className="px-4 py-2">Check-In</th>
                  <th className="px-4 py-2">Check-Out</th>
                  <th className="px-4 py-2">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F222A]">
                {attendance.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 text-xs text-[var(--fg)]">
                      {new Date(a.check_in_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--mut)]">
                      {a.check_out_at ? new Date(a.check_out_at).toLocaleTimeString() : "Active"}
                    </td>
                    <td className="px-4 py-2.5 uppercase text-[11px] font-mono text-[var(--mut)]">
                      {a.method}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
