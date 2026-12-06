"use client";

import { useEffect, useState } from "react";
import { Plus, Check } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

interface Plan {
  id: number;
  name: string;
  duration_days: number;
  price_cents: number;
  description: string;
  features_json: string[];
  active_members: number;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [durationDays, setDurationDays] = useState(30);
  const [priceRupees, setPriceRupees] = useState(1999);
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState("Gym Floor Access, Locker Room");
  const [error, setError] = useState("");

  async function loadPlans() {
    setLoading(true);
    const res = await fetch("/api/plans");
    const data = await res.json();
    setPlans(data.plans || []);
    setLoading(false);
  }

  useEffect(() => {
    loadPlans();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const features = featuresText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        duration_days: Number(durationDays),
        price_rupees: Number(priceRupees),
        description,
        features,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create plan");
      return;
    }
    setShowModal(false);
    setName("");
    setDescription("");
    loadPlans();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Membership Plans"
        description="Configure billing cycles, pricing tiers, and active subscriber counts."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Plan
          </button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 rounded-lg glass-card" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {plans.map((p) => (
            <div
              key={p.id}
              className="rounded-lg glass-card hover:border-[#2A2E39] p-5 flex flex-col justify-between space-y-4 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md glass-card text-zinc-300">
                    {p.duration_days}d cycle
                  </span>
                  <span className="text-[11px] font-mono text-[var(--acc)]">
                    {p.active_members} active
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[var(--fg)]">{p.name}</h3>
                <p className="text-2xl font-semibold tracking-tight text-[var(--fg)] tabular-nums">
                  ₹{Math.round(p.price_cents / 100).toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-[var(--mut)] leading-relaxed">{p.description}</p>
                <ul className="space-y-1.5 pt-2 border-t border-[var(--line)]">
                  {(p.features_json || []).map((f) => (
                    <li key={f} className="flex items-center gap-2 text-xs text-zinc-300">
                      <Check className="w-3.5 h-3.5 text-[var(--acc)] shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New Membership Plan" maxWidth="max-w-md">
        {error && (
          <div className="mb-3 rounded-md bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Plan Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Student Special"
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Duration (Days)</label>
              <input
                type="number"
                required
                min={1}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Price (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={priceRupees}
                onChange={(e) => setPriceRupees(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Features (comma separated)</label>
            <input
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#1B1F28] text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
            >
              Save Plan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
