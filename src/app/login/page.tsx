"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell, Lock, Mail, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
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

  function fillDemo() {
    setEmail("admin@gymos.local");
    setPassword("Admin@123");
    setError("");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
      <div className="w-full max-w-[400px] space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Link
            href="/"
            className="w-10 h-10 border border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_12%,transparent)] flex items-center justify-center text-[var(--acc)]"
          >
            <Dumbbell className="w-4 h-4" />
          </Link>
          <span className="hud-mono text-[var(--acc)]">RF // WORKSPACE ACCESS</span>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">Sign in to GymOS</h1>
          <p className="text-xs text-[var(--mut)]">
            Operations workspace for memberships, billing &amp; coaching
          </p>
        </div>

        <div className="glass-card p-6 space-y-4">
          {error && (
            <div className="border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="hud-mono block text-[var(--fg)]">Email</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gymos.local"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent border border-[var(--line)] pl-9 pr-3 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] font-semibold text-xs uppercase tracking-[0.1em] py-3 transition hover:brightness-105 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={fillDemo}
              className="hud-mono text-[var(--acc)] hover:underline cursor-pointer"
            >
              Fill Demo Admin
            </button>
            <Link href="/register" className="hud-mono hover:text-[var(--acc)]">
              Launch New Gym →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
