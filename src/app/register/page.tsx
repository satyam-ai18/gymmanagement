"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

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
    <div className="relative z-10 min-h-screen flex items-center justify-center px-[20px] py-[60px]">
      <div className="w-full max-w-[440px] border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[10px] p-[32px]">
        <div className="neon-badge mb-4">OPEN</div>
        <div className="hud-mono">/register // Step 1 — Your account</div>
        <h2 className="mt-[14px] mb-[16px] text-[clamp(30px,3.4vw,44px)] leading-[1.02] tracking-[-0.03em] font-bold">
          Open your <em className="em-grad">gym account.</em>
        </h2>

        {error && (
          <div className="border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Gym / Club name
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              placeholder="Apex Iron Fitness"
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Owner name
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value.replace(/[0-9]/g, ""))}
              placeholder="Aarya Sharma"
              title="Letters only, no numbers"
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Gmail
            <input
              type="email"
              required
              maxLength={100}
              pattern="[^@\s]+@gmail\.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@gmail.com"
              title="Must end with @gmail.com"
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Password
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <div className="mt-6 mb-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] border border-[var(--acc)] px-[22px] py-[14px] text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
            >
              {loading ? "Creating workspace..." : "Create workspace"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        <p className="hud-mono mt-4">
          Already have a club?{" "}
          <Link href="/login" className="text-[var(--acc)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
