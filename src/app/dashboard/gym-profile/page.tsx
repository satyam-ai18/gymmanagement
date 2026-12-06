"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

const FACILITIES = [
  "AC hall",
  "Steam room",
  "Parking",
  "Lockers",
  "Cardio zone",
  "Personal training",
  "Yoga room",
  "Showers",
];

export default function GymProfilePage() {
  const [gymName, setGymName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [about, setAbout] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [facilities, setFacilities] = useState<string[]>([]);
  const [monthlyPrice, setMonthlyPrice] = useState("1499");
  const [quarterlyPrice, setQuarterlyPrice] = useState("3999");
  const [yearlyPrice, setYearlyPrice] = useState("11999");
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/gym-profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const p = data?.profile;
        if (!p) return;
        setGymName(p.gym_name || "");
        setCity(p.city || "");
        setPhone(p.phone || "");
        setAbout(p.about || "");
        setLatitude(p.latitude != null ? String(p.latitude) : "");
        setLongitude(p.longitude != null ? String(p.longitude) : "");
        setFacilities(Array.isArray(p.facilities_json) ? p.facilities_json : []);
        setMonthlyPrice(String(Math.round((p.monthly_price_cents ?? 149900) / 100)));
        setQuarterlyPrice(String(Math.round((p.quarterly_price_cents ?? 399900) / 100)));
        setYearlyPrice(String(Math.round((p.yearly_price_cents ?? 1199900) / 100)));
      })
      .catch(() => {});
  }, []);

  function toggleFacility(item: string) {
    setFacilities((prev) =>
      prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/gym-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gym_name: gymName,
          city,
          phone,
          about,
          latitude: latitude.trim() === "" ? null : Number(latitude),
          longitude: longitude.trim() === "" ? null : Number(longitude),
          facilities,
          monthly_price_cents: Math.round(Number(monthlyPrice || 0) * 100),
          quarterly_price_cents: Math.round(Number(quarterlyPrice || 0) * 100),
          yearly_price_cents: Math.round(Number(yearlyPrice || 0) * 100),
        }),
      });
      const data = await res.json();
      setStatusMsg(res.ok ? "Saved gym profile." : data.error || "Failed to save.");
    } catch {
      setStatusMsg("Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <PageHeader
        title="Gym profile"
        description="Your gym details, facilities and membership prices."
      />

      <div className="glass-card p-[18px] space-y-3">
        <span className="hud-mono">Gym details</span>
        <label className="block text-sm text-[var(--mut)]">
          Gym name
          <input
            required
            value={gymName}
            onChange={(e) => setGymName(e.target.value)}
            className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-sm text-[var(--mut)]">
            City
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
          <label className="block text-sm text-[var(--mut)]">
            Phone
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-sm text-[var(--mut)]">
            Gate Latitude (optional, for 100m QR geofence)
            <input
              type="number"
              step="any"
              placeholder="e.g. 28.6139"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
          <label className="block text-sm text-[var(--mut)]">
            Gate Longitude (optional, for 100m QR geofence)
            <input
              type="number"
              step="any"
              placeholder="e.g. 77.2090"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
        </div>
      </div>

      <div className="glass-card p-[18px] space-y-3">
        <span className="hud-mono">Facilities you offer</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {FACILITIES.map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm text-[var(--fg)] cursor-pointer">
              <input
                type="checkbox"
                checked={facilities.includes(f)}
                onChange={() => toggleFacility(f)}
              />
              {f}
            </label>
          ))}
        </div>
      </div>

      <div className="glass-card p-[18px] space-y-3">
        <span className="hud-mono">Your membership prices (₹)</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-sm text-[var(--mut)]">
            Monthly
            <input
              type="number"
              value={monthlyPrice}
              onChange={(e) => setMonthlyPrice(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
          <label className="block text-sm text-[var(--mut)]">
            3 months
            <input
              type="number"
              value={quarterlyPrice}
              onChange={(e) => setQuarterlyPrice(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
          <label className="block text-sm text-[var(--mut)]">
            Yearly
            <input
              type="number"
              value={yearlyPrice}
              onChange={(e) => setYearlyPrice(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
            />
          </label>
        </div>
        <label className="block text-sm text-[var(--mut)]">
          About your gym
          <input
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            placeholder="Timings, offers, anything members should know"
            className="w-full bg-transparent border border-[var(--line)] p-3 mt-1 text-[var(--fg)]"
          />
        </label>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="bg-[var(--acc)] text-[var(--acc-fg)] px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save details"}
        </button>
        {statusMsg && <span className="hud-mono text-[var(--acc)]">{statusMsg}</span>}
      </div>
    </form>
  );
}
