"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface MemberOption {
  id: number;
  member_code: string;
  full_name: string;
  status: string;
}

interface AttendanceLog {
  id: number;
  member_id: number;
  member_code: string;
  full_name: string;
  plan_name: string | null;
  check_in_at: string;
  check_out_at: string | null;
  method: string;
}

export default function AttendancePage() {
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [monthVisits, setMonthVisits] = useState(0);
  const [uniqueMembers, setUniqueMembers] = useState(0);
  const [searchQ, setSearchQ] = useState("");
  const [filterMethod, setFilterMethod] = useState("all");
  const [selectedId, setSelectedId] = useState<number>(0);
  const [method, setMethod] = useState<"desk" | "qr" | "manual">("desk");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set("q", searchQ.trim());
    if (filterMethod !== "all") params.set("method", filterMethod);
    const [mRes, aRes] = await Promise.all([
      fetch("/api/members"),
      fetch(`/api/attendance?${params.toString()}`),
    ]);
    const mJson = await mRes.json();
    const aJson = await aRes.json();
    const mList = mJson.members || [];
    setMembers(mList);
    if (mList.length > 0 && selectedId === 0) setSelectedId(mList[0].id);
    setLogs(aJson.logs || []);
    setMonthVisits(aJson.monthlySummary?.monthVisits ?? 0);
    setUniqueMembers(aJson.monthlySummary?.uniqueMembers ?? 0);
  }

  useEffect(() => {
    refresh();
  }, [searchQ, filterMethod]);

  async function record(action: "check_in" | "check_out", memberId = selectedId) {
    setMessage("");
    setError("");
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: memberId, action, method }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Action failed");
      return;
    }
    setMessage(action === "check_in" ? "Member checked in." : "Member checked out.");
    refresh();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance & Check-In Desk"
        description={`Monthly visits: ${monthVisits} · Unique members this month: ${uniqueMembers}`}
      />

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          placeholder="Filter logs by member name or code..."
          className="flex-1 max-w-sm glass-card rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
        />
        <select
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="glass-card rounded-md px-3 py-1.5 text-[13px] text-zinc-300"
        >
          <option value="all">All Methods</option>
          <option value="desk">Desk</option>
          <option value="qr">QR</option>
          <option value="manual">Manual</option>
        </select>
      </div>

      <div className="rounded-lg glass-card p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-end">
        <div className="flex-1">
          <label className="text-xs text-[var(--mut)]">Select Member</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-2 text-[13px] text-[var(--fg)]"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name} ({m.member_code}) — {m.status}
              </option>
            ))}
          </select>
        </div>
        <div className="w-full md:w-40">
          <label className="text-xs text-[var(--mut)]">Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as "desk" | "qr" | "manual")}
            className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-2 text-[13px] text-[var(--fg)]"
          >
            <option value="desk">Front Desk</option>
            <option value="qr">QR Scan</option>
            <option value="manual">Manual</option>
          </select>
        </div>
        <button
          onClick={() => record("check_in")}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5" />
          Check In
        </button>
        <button
          onClick={() => record("check_out")}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1B1F28] hover:bg-[#232834] border border-[#262A34] text-[var(--fg)] font-medium text-xs cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Check Out
        </button>
      </div>

      {message && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {message}
        </div>
      )}
      {error && (
        <div className="px-3.5 py-2 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Method</th>
                <th className="px-4 py-2.5">Check-In</th>
                <th className="px-4 py-2.5">Status / Check-Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#151820]">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/dashboard/members/${l.member_id}`}
                      className="font-medium text-[var(--fg)] hover:text-[var(--acc)]"
                    >
                      {l.full_name}
                    </Link>
                    <p className="text-[11px] font-mono text-[var(--mut)]">{l.member_code}</p>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-300">{l.plan_name || "—"}</td>
                  <td className="px-4 py-2.5 uppercase text-[11px] font-mono text-[var(--mut)]">
                    {l.method}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-zinc-300 tabular-nums">
                    {new Date(l.check_in_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--mut)]">
                    {l.check_out_at ? (
                      new Date(l.check_out_at).toLocaleTimeString()
                    ) : (
                      <StatusBadge status="active" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
