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
    setShowModal(false);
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
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Phone *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
    </div>
  );
}
