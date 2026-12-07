"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";

interface Trainer {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  specialty: string;
  shift: string;
  status: string;
  active_clients: number;
}

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("Strength & Conditioning");
  const [shift, setShift] = useState("Morning (6 AM - 2 PM)");
  const [error, setError] = useState("");
  const [createdLogin, setCreatedLogin] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
    gymName: string;
  } | null>(null);
  const [copyMsg, setCopyMsg] = useState("");

  async function load() {
    const res = await fetch("/api/trainers");
    const data = await res.json();
    setTrainers(data.trainers || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/trainers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, email, phone, specialty, shift }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add trainer");
      return;
    }
    const trainerName = fullName.trim() || data.trainer?.full_name || "Trainer";
    setShowModal(false);
    if (data.trainerLogin?.email && data.trainerLogin?.temporaryPassword) {
      setCopyMsg("");
      setCreatedLogin({
        name: trainerName,
        email: data.trainerLogin.email,
        temporaryPassword: data.trainerLogin.temporaryPassword,
        gymName: data.trainerLogin.gymName || "Your Gym",
      });
    }
    setFullName("");
    setEmail("");
    setPhone("");
    load();
  }

  async function toggleStatus(t: Trainer) {
    const next = t.status === "active" ? "on_leave" : "active";
    await fetch("/api/trainers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: t.id, status: next }),
    });
    load();
  }

  async function remove(id: number) {
    await fetch(`/api/trainers?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trainers & Coaches"
        description="Manage coaching staff, shift schedules, and client capacity."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Trainer
          </button>
        }
      />

      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Trainer</th>
                <th className="px-4 py-2.5">Specialty</th>
                <th className="px-4 py-2.5">Shift</th>
                <th className="px-4 py-2.5">Clients</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {trainers.map((t) => (
                <tr key={t.id} className="hover:bg-[#151820]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--fg)]">{t.full_name}</p>
                    <p className="text-[11px] text-[var(--mut)]">{t.email} · {t.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{t.specialty}</td>
                  <td className="px-4 py-3 text-xs text-[var(--mut)]">{t.shift}</td>
                  <td className="px-4 py-3 font-mono text-[var(--fg)] tabular-nums">
                    {t.active_clients}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleStatus(t)} className="cursor-pointer" title="Toggle status">
                      <StatusBadge status={t.status} />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => remove(t.id)}
                      className="p-1.5 rounded-md hover:bg-rose-500/15 text-[var(--mut)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Add Trainer" maxWidth="max-w-md">
        {error && (
          <div className="mb-3 rounded-md bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Full Name *</label>
            <input
              required
              maxLength={60}
              title="Letters only, no numbers"
              value={fullName}
              onChange={(e) => setFullName(e.target.value.replace(/[0-9]/g, ""))}
              placeholder="Vikram Singh"
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Gmail *</label>
              <input
                type="email"
                required
                maxLength={100}
                pattern="[^@\s]+@gmail\.com"
                title="Must end with @gmail.com"
                placeholder="vikram@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                title="Enter 10 digit mobile number"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Specialty</label>
            <input
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Shift</label>
            <input
              required
              value={shift}
              onChange={(e) => setShift(e.target.value)}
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
              Save Trainer
            </button>
          </div>
        </form>
      </Modal>

      {/* One-time Trainer Login Credentials Modal */}
      <Modal
        open={Boolean(createdLogin)}
        onClose={() => setCreatedLogin(null)}
        title="Trainer Login Created"
        subtitle="Share this once. The trainer can sign in and scan the Gate QR for check-in/check-out."
      >
        {createdLogin && (() => {
          const loginUrl =
            typeof window !== "undefined" ? `${window.location.origin}/login` : "/login";
          const inviteText = `Hi ${createdLogin.name}, welcome to ${createdLogin.gymName} 💪\nYour GYMTRIX trainer account is ready.\n\nLink: ${loginUrl}\nEmail: ${createdLogin.email}\nTemporary password: ${createdLogin.temporaryPassword}\n\nSign in once and set your own password. Then you can view your clients and scan the Gate QR to check in/out.`;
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
