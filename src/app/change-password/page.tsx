"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update password");
        return;
      }
      router.push(data.redirectTo || "/member");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-[20px] py-[60px]">
      <div className="w-full max-w-[440px] border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[10px] p-[32px]">
        <div className="hud-mono">/change-password // First sign in</div>
        <h2 className="mt-[14px] mb-[12px] text-[clamp(28px,3.2vw,40px)] leading-[1.02] tracking-[-0.03em] font-bold">
          Set your <em className="not-italic text-[var(--acc)]">new password.</em>
        </h2>
        <p className="text-xs text-[var(--mut)] mb-4">
          Replace your temporary password before opening your dashboard.
        </p>

        {error && (
          <div className="border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label className="block mt-3 text-[14px] text-[var(--mut)]">
            New password
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>
          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Confirm new password
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="mt-6 inline-flex items-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] border border-[var(--acc)] px-[22px] py-[14px] text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save password"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
