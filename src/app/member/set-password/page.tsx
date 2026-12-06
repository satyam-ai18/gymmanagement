"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

export default function MemberSetPasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (newPassword.length < 8) {
      setIsError(true);
      setMessage("Use at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setIsError(true);
      setMessage("The two passwords are different.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setMessage(data.error || "Failed to save password.");
        return;
      }
      setIsError(false);
      setMessage("✓ Password saved. Opening your dashboard…");
      router.push(data.redirectTo || "/member");
      router.refresh();
    } catch {
      setIsError(true);
      setMessage("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-[20px] py-[60px]">
      <div className="w-full max-w-[440px] border border-[var(--line)] rounded-[12px] bg-[color-mix(in_srgb,var(--bg)_84%,transparent)] backdrop-blur-[10px] p-[28px]">
        <div className="hud-mono">/member/set-password</div>
        <h1 className="mt-2 mb-2 text-[clamp(26px,3.2vw,34px)] leading-[1.08] tracking-[-0.02em] font-bold">
          Set your own password
        </h1>
        <p className="text-[14px] text-[var(--mut)] mb-5 leading-relaxed">
          First time only. The temporary password stops working after this.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="block mt-3 text-[14px] text-[var(--mut)]">
            New password (8+ characters)
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] rounded-[10px] text-[var(--fg)] p-[12px] mt-[6px] focus:outline-2 focus:outline-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Type it again
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] rounded-[10px] text-[var(--fg)] p-[12px] mt-[6px] focus:outline-2 focus:outline-[var(--acc)]"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full mt-5 inline-flex items-center justify-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] rounded-[10px] px-[22px] py-[13px] text-[14px] font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save and continue"}
            <ArrowRight className="w-4 h-4" />
          </button>

          {message && (
            <div
              className={`mt-3 text-[14px] min-h-[20px] ${
                isError ? "text-rose-300" : "text-emerald-300"
              }`}
            >
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
