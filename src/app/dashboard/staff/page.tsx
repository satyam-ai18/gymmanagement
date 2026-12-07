"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

interface StaffRow {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role_title: string;
  status: string;
}

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleTitle, setRoleTitle] = useState("Front Desk");
  const [error, setError] = useState("");

  async function loadStaff() {
    const res = await fetch("/api/staff");
    if (res.ok) setStaff((await res.json()).staff || []);
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, email, phone, role_title: roleTitle }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not add staff");
      return;
    }
    setFullName("");
    setEmail("");
    setPhone("");
    loadStaff();
  }

  async function handleRemove(id: number) {
    await fetch(`/api/staff?id=${id}`, { method: "DELETE" });
    loadStaff();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Staff"
        description="Add front desk and club staff for your gym."
      />

      <form onSubmit={handleAdd} className="glass-card p-[18px] space-y-3">
        <span className="hud-mono">Add staff member</span>
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            maxLength={60}
            placeholder="Full name"
            title="Letters only, no numbers"
            value={fullName}
            onChange={(e) => setFullName(e.target.value.replace(/[0-9]/g, ""))}
            className="bg-transparent border border-[var(--line)] p-2.5 text-sm text-[var(--fg)]"
          />
          <input
            required
            type="email"
            maxLength={100}
            pattern="[^@\s]+@gmail\.com"
            placeholder="staff@gmail.com"
            title="Must end with @gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-transparent border border-[var(--line)] p-2.5 text-sm text-[var(--fg)]"
          />
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            pattern="[0-9]{10}"
            placeholder="10-digit mobile"
            title="Enter 10 digit mobile number"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            className="bg-transparent border border-[var(--line)] p-2.5 text-sm text-[var(--fg)]"
          />
          <input
            maxLength={50}
            placeholder="Role (e.g. Front Desk)"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="bg-transparent border border-[var(--line)] p-2.5 text-sm text-[var(--fg)]"
          />
        </div>
        <button
          type="submit"
          className="bg-[var(--acc)] text-[var(--acc-fg)] px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] cursor-pointer"
        >
          Add staff
        </button>
      </form>

      <div className="glass-card p-[18px]">
        {staff.length === 0 ? (
          <p className="text-sm text-[var(--mut)]">No staff added yet.</p>
        ) : (
          staff.map((s, i) => (
            <div
              key={s.id}
              className={`flex items-center justify-between gap-3 py-3 text-sm ${
                i > 0 ? "border-t border-[var(--line)]" : ""
              }`}
            >
              <div>
                <p className="font-medium text-[var(--fg)]">{s.full_name}</p>
                <p className="hud-mono">
                  {s.role_title} · {s.email} {s.phone ? `· ${s.phone}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(s.id)}
                className="p-1.5 text-[var(--mut)] hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
