"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/superadmin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, totp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      router.push("/superadmin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center min-[801px]:justify-start min-[801px]:pl-[190px] px-[20px] pt-[110px] pb-[60px]">
      <div className="w-full max-w-[440px] border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[10px] p-[32px]">
        <div className="hud-mono">/admin // Super admin only</div>
        <h2 className="mt-[14px] mb-[16px] text-[clamp(30px,3.4vw,44px)] leading-[1.02] tracking-[-0.03em] font-bold">
          Admin <em className="not-italic text-[var(--acc)]">sign in.</em>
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
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Password
            <input
              type="password"
              required
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            6-digit code
            <input
              type="text"
              required
              inputMode="numeric"
              maxLength={6}
              pattern="\d{6}"
              autoComplete="off"
              value={totp}
              onChange={(e) => setTotp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] tracking-[0.25em] font-mono focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <div className="mt-6 mb-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] border border-[var(--acc)] px-[22px] py-[14px] text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Sign in"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        <p className="hud-mono mt-4">
          This link is only a login page. Opening it in another browser gives no access.
        </p>
      </div>
    </div>
  );
}
