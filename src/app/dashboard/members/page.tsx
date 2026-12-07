"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  UserCheck,
  Snowflake,
  Trash2,
  Pencil,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";

interface Member {
  id: number;
  member_code: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  plan_id: number | null;
  plan_name: string | null;
  status: "active" | "expired" | "frozen" | "pending";
  join_date: string;
  expiry_date: string;
  notes: string;
}

interface Plan {
  id: number;
  name: string;
  duration_days: number;
  price_cents: number;
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [createdLogin, setCreatedLogin] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
    gymName: string;
  } | null>(null);
  const [copyMsg, setCopyMsg] = useState("");
  const [toast, setToast] = useState("");

  // Add form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [planId, setPlanId] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "cash" | "bank_transfer">("upi");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editStatus, setEditStatus] = useState<Member["status"]>("active");
  const [editPlanId, setEditPlanId] = useState<number>(0);
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState("");

  const loadMembers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (planFilter) params.set("planId", planFilter);
    params.set("page", String(page));
    params.set("limit", "15");
    const res = await fetch(`/api/members?${params.toString()}`);
    const data = await res.json();
    setMembers(data.members || []);
    setTotalPages(data.totalPages || 1);
    setTotalCount(data.total || 0);
    setLoading(false);
  }, [q, statusFilter, planFilter, page]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    fetch("/api/plans")
      .then((r) => r.json())
      .then((data) => {
        const list = data.plans || [];
        setPlans(list);
        if (list.length > 0) setPlanId(list[0].id);
      });
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          gender,
          plan_id: planId,
          payment_method: paymentMethod,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to add member");
        return;
      }
      setShowAdd(false);
      if (data.memberLogin?.email && data.memberLogin?.temporaryPassword) {
        setCopyMsg("");
        setCreatedLogin({
          name: fullName.trim() || data.member?.full_name || "Member",
          email: data.memberLogin.email,
          temporaryPassword: data.memberLogin.temporaryPassword,
          gymName: data.memberLogin.gymName || "Iron House Gym",
        });
      }
      setFullName("");
      setEmail("");
      setPhone("");
      setNotes("");
      notify(`Enrolled ${data.member.full_name} (${data.member.member_code})`);
      loadMembers();
    } catch {
      setFormError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  function openEditModal(member: Member) {
    setEditingMember(member);
    setEditName(member.full_name);
    setEditPhone(member.phone);
    setEditStatus(member.status);
    setEditPlanId(member.plan_id || (plans[0]?.id ?? 0));
    setEditNotes(member.notes || "");
    setEditError("");
  }

  async function handleEditMember(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember) return;
    setEditError("");
    const res = await fetch(`/api/members/${editingMember.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: editName,
        phone: editPhone,
        status: editStatus,
        plan_id: editPlanId || undefined,
        notes: editNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setEditError(data.error || "Failed to update member");
      return;
    }
    setEditingMember(null);
    notify(`Updated ${editName}`);
    loadMembers();
  }

  async function handleToggleFreeze(member: Member) {
    const nextStatus = member.status === "frozen" ? "active" : "frozen";
    const res = await fetch(`/api/members/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      notify(`${member.full_name} marked as ${nextStatus}`);
      loadMembers();
    }
  }

  async function handleQuickCheckIn(member: Member) {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: member.id, action: "check_in", method: "desk" }),
    });
    if (res.ok) notify(`Checked in ${member.full_name}`);
  }

  async function handleDelete(member: Member) {
    const res = await fetch(`/api/members/${member.id}`, { method: "DELETE" });
    if (res.ok) {
      notify(`Removed ${member.full_name}`);
      loadMembers();
    } else {
      const data = await res.json();
      notify(data.error || "Delete failed");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Member Directory"
        description="Searchable database of gym members, plans, and active statuses."
        actions={
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Member
          </button>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {toast}
        </div>
      )}

      {/* Search & Advanced Filters */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, code, email, phone..."
              className="w-full glass-card rounded-md pl-9 pr-3 py-1.5 text-[13px] text-[var(--fg)] placeholder:text-zinc-600 focus:outline-none focus:border-[var(--acc)]"
            />
          </div>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            aria-label="Filter by plan"
            className="glass-card rounded-md px-3 py-1.5 text-[13px] text-zinc-300 focus:outline-none focus:border-[var(--acc)]"
          >
            <option value="">All Plans</option>
            {plans.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["all", "active", "frozen", "expired"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition cursor-pointer ${
                statusFilter === st
                  ? "bg-[#1E222D] text-[var(--fg)] border border-[#2F3545]"
                  : "bg-[#111318] text-[var(--mut)] border border-[var(--line)] hover:text-[var(--fg)]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] font-medium uppercase tracking-wider text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Contact</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Expiry</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-[var(--mut)]">
                    Loading members...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-[var(--mut)]">
                    No members match your current filters.
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-[#151820] transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/members/${m.id}`}
                        className="font-medium text-[var(--fg)] hover:text-[var(--acc)] inline-flex items-center gap-1"
                      >
                        {m.full_name}
                        <ExternalLink className="w-3 h-3 text-zinc-600" />
                      </Link>
                      <p className="text-[11px] font-mono text-[var(--mut)]">{m.member_code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-300 tabular-nums">{m.phone}</p>
                      <p className="text-[11px] text-[var(--mut)]">{m.email}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{m.plan_name || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--mut)] tabular-nums">
                      {m.expiry_date}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleQuickCheckIn(m)}
                          title="Check In"
                          className="p-1.5 rounded-md hover:bg-[#1E222D] text-[var(--mut)] hover:text-[var(--acc)] transition cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleFreeze(m)}
                          title={m.status === "frozen" ? "Unfreeze" : "Freeze Membership"}
                          className="p-1.5 rounded-md hover:bg-[#1E222D] text-[var(--mut)] hover:text-sky-300 transition cursor-pointer"
                        >
                          <Snowflake className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(m)}
                          title="Edit Member"
                          className="p-1.5 rounded-md hover:bg-[#1E222D] text-[var(--mut)] hover:text-amber-300 transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(m)}
                          title="Delete Member"
                          className="p-1.5 rounded-md hover:bg-rose-500/15 text-[var(--mut)] hover:text-rose-400 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 border-t border-[var(--line)] flex items-center justify-between text-xs text-[var(--mut)]">
          <span>
            Showing page <strong className="text-[var(--fg)]">{page}</strong> of{" "}
            <strong className="text-[var(--fg)]">{totalPages}</strong> ({totalCount} members)
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded glass-card disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded glass-card disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Member Modal */}
      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Enroll New Member"
        subtitle="Creates a member profile, sets expiry date, and records initial payment."
      >
        {formError && (
          <div className="mb-3 rounded-md bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {formError}
          </div>
        )}
        <form onSubmit={handleAddMember} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Full Name *</label>
              <input
                required
                maxLength={60}
                value={fullName}
                onChange={(e) => setFullName(e.target.value.replace(/[0-9]/g, ""))}
                placeholder="Rahul Verma"
                title="Letters only, no numbers"
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Mobile (10 digits) *</label>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="9876500000"
                title="Enter 10 digit mobile number"
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Gmail *</label>
              <input
                type="email"
                required
                maxLength={100}
                pattern="[^@\s]+@gmail\.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rahul@gmail.com"
                title="Must end with @gmail.com"
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "male" | "female" | "other")}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Membership Plan *</label>
              <select
                value={planId}
                onChange={(e) => setPlanId(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (₹{Math.round(p.price_cents / 100)} / {p.duration_days}d)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as "upi" | "card" | "cash" | "bank_transfer")
                }
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--mut)]">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Goals, batch preference, medical notes..."
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium text-zinc-300 bg-[#1B1F28] hover:bg-[#232834] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Enrolling..." : "Enroll & Record Payment"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Member Modal */}
      <Modal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={`Edit ${editingMember?.member_code || "Member"}`}
      >
        {editError && (
          <div className="mb-3 rounded-md bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {editError}
          </div>
        )}
        <form onSubmit={handleEditMember} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Full Name</label>
            <input
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Phone</label>
            <input
              required
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as Member["status"])}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="active">Active</option>
                <option value="frozen">Frozen</option>
                <option value="expired">Expired</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Plan</label>
              <select
                value={editPlanId}
                onChange={(e) => setEditPlanId(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Notes</label>
            <input
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#1B1F28] text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* One-time Member Login Credentials Modal */}
      <Modal
        open={Boolean(createdLogin)}
        onClose={() => setCreatedLogin(null)}
        title="Member Login Created"
        subtitle="After adding a member, copy this invite and send it on WhatsApp or SMS."
      >
        {createdLogin && (() => {
          const loginUrl =
            typeof window !== "undefined" ? `${window.location.origin}/login` : "/login";
          const inviteText = `Hi ${createdLogin.name}, welcome to ${createdLogin.gymName} 💪\nYour GYMOS account is ready.\n\nLink: ${loginUrl}\nEmail: ${createdLogin.email}\nTemporary password: ${createdLogin.temporaryPassword}\n\nSign in once and set your own password. Then you can see your plan, visits, workout and diet.`;
          return (
            <div className="space-y-3 text-sm">
              <div className="rounded-md border border-[var(--line)] bg-white/[0.02] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--mut)]">Login email</span>
                  <code className="font-mono text-xs text-[var(--acc)] select-all">
                    {createdLogin.email}
                  </code>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--mut)]">Temporary password</span>
                  <code className="font-mono text-xs px-2 py-0.5 rounded bg-black/40 border border-[var(--line)] text-white select-all">
                    {createdLogin.temporaryPassword}
                  </code>
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed bg-white/[0.03] border border-[var(--line)] rounded-lg p-3.5 text-[var(--fg)] select-all">
                {inviteText}
              </pre>
              <p className="text-xs text-amber-300">
                This temporary password is shown only once and cannot be retrieved later.
              </p>
              <div className="pt-2 flex items-center justify-between gap-2 border-t border-[var(--line)]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard
                          .writeText(inviteText)
                          .then(() => setCopyMsg("Copied"))
                          .catch(() => setCopyMsg("Select the text and copy it"));
                      } else {
                        setCopyMsg("Select the text and copy it");
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-md text-xs font-medium border border-[var(--line)] text-[var(--fg)] hover:border-[var(--fg)] cursor-pointer"
                  >
                    Copy message
                  </button>
                  {copyMsg && <span className="hud-mono text-[var(--acc)]">{copyMsg}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => setCreatedLogin(null)}
                  className="px-4 py-1.5 rounded-md text-xs font-semibold bg-[var(--acc)] text-[var(--acc-fg)] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
