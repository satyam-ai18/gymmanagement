"use client";

import { useEffect, useState } from "react";
import { Save, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

export default function SettingsPage() {
  const [gymName, setGymName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [address, setAddress] = useState("");
  const [operatingHours, setOperatingHours] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) {
          setGymName(data.settings.gym_name);
          setSupportEmail(data.settings.support_email);
          setSupportPhone(data.settings.support_phone);
          setAddress(data.settings.address);
          setOperatingHours(data.settings.operating_hours);
          setCurrency(data.settings.currency);
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setError("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gym_name: gymName,
        support_email: supportEmail,
        support_phone: supportPhone,
        address,
        operating_hours: operatingHours,
        currency,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update settings");
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Club Settings"
        description="Manage organization profile and operating hours."
      />

      {saved && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Settings saved to database.
        </div>
      )}
      {error && (
        <div className="px-3.5 py-2 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-lg glass-card p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[var(--mut)]">Club Name</label>
            <input
              required
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Support Email</label>
            <input
              type="email"
              required
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-[var(--mut)]">Support Phone</label>
            <input
              required
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Operating Hours</label>
            <input
              required
              value={operatingHours}
              onChange={(e) => setOperatingHours(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Currency</label>
            <input
              required
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-[var(--mut)]">Club Address</label>
          <input
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
          />
        </div>

        <div className="pt-3 border-t border-[var(--line)] flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
