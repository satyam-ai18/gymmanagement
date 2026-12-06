"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";

interface Enquiry {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  source: string;
  interest: string;
  status: "new" | "contacted" | "trial" | "converted" | "lost";
  notes: string;
}

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("Walk-in");
  const [interest, setInterest] = useState("Quarterly Pro");
  const [notes, setNotes] = useState("");

  async function load() {
    const res = await fetch("/api/enquiries");
    const data = await res.json();
    setEnquiries(data.enquiries || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, phone, email, source, interest, notes }),
    });
    if (res.ok) {
      setShowModal(false);
      setFullName("");
      setPhone("");
      setEmail("");
      setNotes("");
      load();
    }
  }

  async function updateStatus(id: number, status: string) {
    await fetch("/api/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  }

  async function remove(id: number) {
    await fetch(`/api/enquiries?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads & Enquiries"
        description="Track walk-ins, trial bookings, and membership conversions."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Enquiry
          </button>
        }
      />

      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Lead</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Interest</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Notes</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {enquiries.map((q) => (
                <tr key={q.id} className="hover:bg-[#151820]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--fg)]">{q.full_name}</p>
                    <p className="text-[11px] text-[var(--mut)]">{q.phone} {q.email && `· ${q.email}`}</p>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{q.source}</td>
                  <td className="px-4 py-3 text-zinc-300">{q.interest}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={q.status} />
                      <select
                        value={q.status}
                        onChange={(e) => updateStatus(q.id, e.target.value)}
                        aria-label="Update lead status"
                        className="bg-transparent border border-[var(--line)] rounded px-1.5 py-0.5 text-[11px] text-zinc-300"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="trial">Trial</option>
                        <option value="converted">Converted</option>
                        <option value="lost">Lost</option>
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--mut)] max-w-xs truncate">{q.notes || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => remove(q.id)}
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

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Log New Enquiry" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Name *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="Walk-in">Walk-in</option>
                <option value="Instagram">Instagram</option>
                <option value="Referral">Referral</option>
                <option value="Google">Google</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Interest</label>
              <input
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              Save Enquiry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
