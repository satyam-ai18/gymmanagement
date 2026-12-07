"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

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
      router.push(data.redirectTo || "/dashboard");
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
    <div className="relative z-10 min-h-screen flex items-center justify-center px-[20px] py-[60px]">
      <div className="w-full max-w-[440px] border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[10px] p-[32px]">
        <div className="neon-badge mb-4">SIGN IN</div>
        <div className="hud-mono">/login // Existing club</div>
        <h2 className="mt-[14px] mb-[16px] text-[clamp(30px,3.4vw,44px)] leading-[1.02] tracking-[-0.03em] font-bold">
          Welcome <em className="em-grad">back.</em>
        </h2>

        {error && (
          <div className="border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gymos.local"
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <div className="flex flex-wrap gap-3 mt-6 mb-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] border border-[var(--acc)] px-[22px] py-[14px] text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {process.env.NODE_ENV !== "production" && (
              <button
                type="button"
                onClick={fillDemo}
                className="inline-flex items-center gap-2 bg-transparent text-[var(--fg)] border border-[var(--line)] hover:border-[var(--fg)] px-[22px] py-[14px] text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer"
              >
                Fill Demo Admin
              </button>
            )}
          </div>
        </form>

        <p className="hud-mono mt-4 flex items-center justify-between gap-3 flex-wrap">
          <span>
            New gym?{" "}
            <Link href="/register" className="text-[var(--acc)] hover:underline">
              Launch a workspace
            </Link>
          </span>
          <Link href="/forgot-password" className="text-[var(--acc)] hover:underline">
            Forgot password?
          </Link>
        </p>
      </div>
    </div>
  );
}
