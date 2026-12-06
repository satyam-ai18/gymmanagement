"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Dumbbell, Lock, Mail, User, ArrowRight, ShieldCheck } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [gymName, setGymName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gym_name: gymName, name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create gym workspace");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
      <div className="w-full max-w-[440px] space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Link
            href="/"
            className="w-10 h-10 border border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_12%,transparent)] flex items-center justify-center text-[var(--acc)]"
          >
            <Dumbbell className="w-4 h-4" />
          </Link>
          <span className="hud-mono text-[var(--acc)]">GR // TENANT PROVISIONING</span>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            Launch Your Gym Workspace
          </h1>
          <p className="text-xs text-[var(--mut)]">
            Create an isolated GymOS workspace for your own fitness club
          </p>
        </div>

        <div className="glass-card p-6 space-y-4">
          {error && (
            <div className="border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="hud-mono block text-[var(--fg)]">Gym / Club Name</label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={gymName}
                  onChange={(e) => setGymName(e.target.value)}
                  placeholder="Apex Iron Fitness"
                  className="w-full bg-transparent border border-[var(--line)] pl-9 pr-3 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="hud-mono block text-[var(--fg)]">Owner / Admin Name</label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarya Sharma"
                  className="w-full bg-transparent border border-[var(--line)] pl-9 pr-3 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="hud-mono block text-[var(--fg)]">Admin Email</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourgym.com"
                  className="w-full bg-transparent border border-[var(--line)] pl-9 pr-3 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="hud-mono block text-[var(--fg)]">Password</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-transparent border border-[var(--line)] pl-9 pr-3 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)]"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 border border-[var(--line)] p-3 text-[11px] text-[var(--mut)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--acc)] shrink-0 mt-0.5" />
              <span>
                Provisions a brand-new tenant workspace. Your members, billing, and trainers stay
                100% isolated from every other gym.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] font-semibold text-xs uppercase tracking-[0.1em] py-3 transition hover:brightness-105 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Creating Workspace..." : "Create Gym Workspace"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[var(--mut)]">
          Already managing a gym on GymOS?{" "}
          <Link href="/login" className="text-[var(--acc)] hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
