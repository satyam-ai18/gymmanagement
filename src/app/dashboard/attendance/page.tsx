"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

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
  method: "desk" | "qr" | "manual" | string;
}

const METHOD_OPTIONS: Array<{ value: "desk" | "qr" | "manual"; label: string }> = [
  { value: "desk", label: "Front desk" },
  { value: "qr", label: "QR code" },
  { value: "manual", label: "Phone" },
];

function formatMethod(m: string): string {
  if (m === "desk") return "Front desk";
  if (m === "qr") return "QR code";
  if (m === "manual") return "Phone";
  return m;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDuration(ms: number): string {
  const mins = Math.max(1, Math.round(ms / 60_000));
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function formatPlanLabel(planName: string | null): string {
  if (!planName) return "—";
  return planName.replace(/\b1\s+months\b/gi, "1 month").replace(/\b1\s+years\b/gi, "1 year");
}

function isSameLocalDay(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function AttendancePage() {
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [monthVisits, setMonthVisits] = useState(0);
  const [searchQ, setSearchQ] = useState("");
  const [filterMethod, setFilterMethod] = useState("all");
  const [memberInput, setMemberInput] = useState("");
  const [method, setMethod] = useState<"desk" | "qr" | "manual">("desk");
  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(text: string) {
    setToastMsg(text);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 3000);
  }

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
    setMembers(mJson.members || []);
    setLogs(aJson.logs || []);
    setMonthVisits(aJson.monthlySummary?.monthVisits ?? 0);
  }

  useEffect(() => {
    refresh();
  }, [searchQ, filterMethod]);

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      clearInterval(interval);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  function findMemberByInput(val: string): MemberOption | undefined {
    const v = val.trim().toLowerCase();
    if (!v) return undefined;
    return members.find(
      (m) =>
        `${m.full_name} (${m.member_code})`.toLowerCase() === v ||
        m.member_code.toLowerCase() === v ||
        m.full_name.toLowerCase() === v
    );
  }

  async function record(action: "check_in" | "check_out", memberId: number, memberName?: string) {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: memberId, action, method }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Action failed");
      return;
    }
    showToast(
      action === "check_in"
        ? `${memberName || "Member"} checked in.`
        : `${memberName || "Member"} checked out.`
    );
    if (action === "check_in") setMemberInput("");
    refresh();
  }

  function handleCheckInClick() {
    const member = findMemberByInput(memberInput);
    if (!member) {
      showToast("Please pick a member from the list.");
      return;
    }
    const alreadyInside = logs.some((l) => l.member_id === member.id && !l.check_out_at);
    if (alreadyInside) {
      showToast(`${member.full_name} is already inside. Check out first.`);
      return;
    }
    record("check_in", member.id, member.full_name);
  }

  const insideNow = useMemo(() => logs.filter((l) => !l.check_out_at), [logs]);

  const cameTodayCount = useMemo(() => {
    const ids = new Set<number>();
    logs.forEach((l) => {
      if (isSameLocalDay(l.check_in_at)) ids.add(l.member_id);
    });
    return ids.size;
  }, [logs]);

  const avgStay = useMemo(() => {
    const completed = logs.filter((l) => Boolean(l.check_out_at));
    if (completed.length === 0) return "—";
    const totalMs = completed.reduce(
      (sum, l) =>
        sum +
        Math.max(0, new Date(l.check_out_at as string).getTime() - new Date(l.check_in_at).getTime()),
      0
    );
    return formatDuration(totalMs / completed.length);
  }, [logs]);

  return (
    <div className="max-w-[1100px] mx-auto space-y-5 pb-12">
      {/* Top Header */}
      <div className="mb-6">
        <div className="hud-mono">GYMOS / Attendance</div>
        <h1 className="mt-1.5 mb-1.5 text-[clamp(28px,3.4vw,40px)] font-bold tracking-[-0.02em] text-[var(--fg)]">
          Attendance
        </h1>
        <p className="text-[16px] leading-[1.5] text-[var(--mut)]">
          See who is in the gym now. Mark check-in and check-out in one tap.
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[14px]">
        <div className="glass-card rounded-[12px] p-[18px]">
          <span className="hud-mono">Came today</span>
          <b className="block text-[34px] font-bold mt-1.5 text-[var(--fg)] tabular-nums">
            {cameTodayCount}
          </b>
          <small className="text-[13px] text-[var(--mut)]">Different members</small>
        </div>
        <div className="glass-card rounded-[12px] p-[18px]">
          <span className="hud-mono">Inside now</span>
          <b className="block text-[34px] font-bold mt-1.5 text-[var(--acc)] tabular-nums">
            {insideNow.length}
          </b>
          <small className="text-[13px] text-[var(--mut)]">Not checked out yet</small>
        </div>
        <div className="glass-card rounded-[12px] p-[18px]">
          <span className="hud-mono">Visits this month</span>
          <b className="block text-[34px] font-bold mt-1.5 text-[var(--fg)] tabular-nums">
            {monthVisits}
          </b>
          <small className="text-[13px] text-[var(--mut)]">All check-ins</small>
        </div>
        <div className="glass-card rounded-[12px] p-[18px]">
          <span className="hud-mono">Average stay</span>
          <b className="block text-[34px] font-bold mt-1.5 text-[var(--fg)] tabular-nums">
            {avgStay}
          </b>
          <small className="text-[13px] text-[var(--mut)]">For members who left</small>
        </div>
      </div>

      {/* Two Side-by-Side Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-[14px]">
        {/* Left: Check in a member */}
        <div className="glass-card rounded-[12px] p-[18px]">
          <h2 className="text-[20px] font-bold mb-3.5 text-[var(--fg)]">Check in a member</h2>
          <label htmlFor="attendance-member-input" className="block text-[14px] text-[var(--mut)] mb-1.5">
            Member (type a name or code)
          </label>
          <input
            id="attendance-member-input"
            list="attendance-members-list"
            value={memberInput}
            onChange={(e) => setMemberInput(e.target.value)}
            placeholder="e.g. Rohan or GYM-1001"
            autoComplete="off"
            className="w-full bg-transparent border border-[var(--line)] rounded-[10px] px-[14px] py-[13px] text-[14px] text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--acc)] focus-visible:outline-offset-2"
          />
          <datalist id="attendance-members-list">
            {members.map((m) => (
              <option key={m.id} value={`${m.full_name} (${m.member_code})`} />
            ))}
          </datalist>

          <span className="block text-[14px] text-[var(--mut)] mt-3.5 mb-1.5">
            How did they come?
          </span>
          <div className="flex gap-2 flex-wrap">
            {METHOD_OPTIONS.map((opt) => {
              const active = method === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMethod(opt.value)}
                  className={`flex-1 min-w-[90px] rounded-[10px] p-[11px] text-sm border cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--acc)] focus-visible:outline-offset-2 ${
                    active
                      ? "border-[var(--acc)] text-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_10%,transparent)]"
                      : "border-[var(--line)] text-[var(--mut)] bg-transparent hover:text-[var(--fg)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCheckInClick}
            className="mt-[18px] w-full rounded-[10px] bg-[var(--acc)] text-[var(--acc-fg)] font-bold text-[14px] px-[22px] py-[13px] cursor-pointer hover:brightness-105 focus-visible:outline-2 focus-visible:outline-[var(--acc)] focus-visible:outline-offset-2"
          >
            Check in
          </button>
        </div>

        {/* Right: Inside the gym now */}
        <div className="glass-card rounded-[12px] p-[18px]">
          <h2 className="text-[20px] font-bold mb-3.5 text-[var(--fg)]">Inside the gym now</h2>
          {insideNow.length === 0 ? (
            <p className="text-[var(--mut)] py-6 text-center text-sm">
              No one is inside right now.
            </p>
          ) : (
            <div>
              {insideNow.map((l, idx) => (
                <div
                  key={l.id}
                  className={`flex items-center justify-between gap-2.5 py-3 ${
                    idx > 0 ? "border-t border-[var(--line)]" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <b className="block text-[15px] text-[var(--fg)] truncate">{l.full_name}</b>
                    <span className="text-[13px] text-[var(--mut)]">
                      {l.member_code} · since {formatTime(l.check_in_at)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => record("check_out", l.member_id, l.full_name)}
                    className="shrink-0 rounded-[8px] border border-[var(--line)] hover:border-[var(--acc)] hover:text-[var(--acc)] text-[var(--fg)] px-3 py-1.5 text-[13px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--acc)] focus-visible:outline-offset-2"
                  >
                    Check out
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Today's Visits Table */}
      <div className="glass-card rounded-[12px] p-[18px]">
        <h2 className="text-[20px] font-bold mb-3.5 text-[var(--fg)]">Today’s visits</h2>
        <div className="flex gap-2.5 flex-wrap mb-3.5">
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search by name or code"
            aria-label="Search visits"
            className="flex-[2] min-w-[200px] bg-transparent border border-[var(--line)] rounded-[10px] px-[14px] py-[11px] text-[14px] text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--acc)] focus-visible:outline-offset-2"
          />
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            aria-label="Filter by method"
            className="flex-1 min-w-[140px] bg-transparent border border-[var(--line)] rounded-[10px] px-[14px] py-[11px] text-[14px] text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--acc)] focus-visible:outline-offset-2"
          >
            <option value="all">All methods</option>
            <option value="desk">Front desk</option>
            <option value="qr">QR code</option>
            <option value="manual">Phone</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-[13px] text-[var(--mut)]">
                <th className="py-2.5 px-3 font-medium">Member</th>
                <th className="py-2.5 px-3 font-medium">Plan</th>
                <th className="py-2.5 px-3 font-medium">Came at</th>
                <th className="py-2.5 px-3 font-medium">Left at</th>
                <th className="py-2.5 px-3 font-medium">Time inside</th>
                <th className="py-2.5 px-3 font-medium">Method</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[var(--mut)] text-sm">
                    No visits found.
                  </td>
                </tr>
              ) : (
                logs.map((l, idx) => {
                  const endMs = l.check_out_at
                    ? new Date(l.check_out_at).getTime()
                    : nowMs;
                  const startMs = new Date(l.check_in_at).getTime();
                  const isLast = idx === logs.length - 1;
                  return (
                    <tr key={l.id} className={isLast ? "" : "border-b border-[var(--line)]"}>
                      <td className="py-3.5 px-3 text-[15px]">
                        <Link
                          href={`/dashboard/members/${l.member_id}`}
                          className="font-bold text-[var(--fg)] hover:text-[var(--acc)] focus-visible:outline-2 focus-visible:outline-[var(--acc)]"
                        >
                          {l.full_name}
                        </Link>
                        <br />
                        <span className="hud-mono">{l.member_code}</span>
                      </td>
                      <td className="py-3.5 px-3 text-[15px] text-[var(--fg)]">
                        {formatPlanLabel(l.plan_name)}
                      </td>
                      <td className="py-3.5 px-3 text-[15px] tabular-nums">
                        {formatTime(l.check_in_at)}
                      </td>
                      <td className="py-3.5 px-3 text-[15px] tabular-nums">
                        {l.check_out_at ? formatTime(l.check_out_at) : "—"}
                      </td>
                      <td className="py-3.5 px-3 text-[15px] tabular-nums">
                        {formatDuration(Math.max(60_000, endMs - startMs))}
                      </td>
                      <td className="py-3.5 px-3 text-[15px]">{formatMethod(l.method)}</td>
                      <td className="py-3.5 px-3 text-[13px]">
                        {l.check_out_at ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--mut)]">
                            Left
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                            Inside
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Second Bottom Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed left-1/2 bottom-6 z-50 -translate-x-1/2 rounded-[10px] bg-[var(--fg)] text-[var(--bg)] px-5 py-3 text-sm font-medium shadow-xl transition-all duration-300 pointer-events-none max-w-[90vw] ${
          toastVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        {toastMsg}
      </div>
    </div>
  );
}
