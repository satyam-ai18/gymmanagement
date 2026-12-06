"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (!email.trim()) {
      setIsError(true);
      setMessage("Please enter your email.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setMessage(data.error || "Unable to send reset link.");
        return;
      }
      setIsError(false);
      setMessage(
        data.message || "If this email is registered, we sent a reset link. Check your inbox."
      );
    } catch {
      setIsError(true);
      setMessage("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-[20px] py-[60px]">
      <div className="w-full max-w-[440px] border border-[var(--line)] rounded-[12px] bg-[color-mix(in_srgb,var(--bg)_84%,transparent)] backdrop-blur-[10px] p-[28px]">
        <div className="hud-mono">/forgot-password</div>
        <h1 className="mt-2 mb-2 text-[clamp(26px,3.2vw,34px)] leading-[1.08] tracking-[-0.02em] font-bold">
          Forgot password
        </h1>
        <p className="text-[14px] text-[var(--mut)] mb-5 leading-relaxed">
          We email a link that works for 30 minutes.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="block mt-3 text-[14px] text-[var(--mut)]">
            Your email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sama@email.com"
              className="w-full bg-transparent border border-[var(--line)] rounded-[10px] text-[var(--fg)] p-[12px] mt-[6px] focus:outline-2 focus:outline-[var(--acc)]"
            />
          </label>

          <button
            type="submit"
            disabled={sending}
            className="w-full mt-5 inline-flex items-center justify-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] rounded-[10px] px-[22px] py-[13px] text-[14px] font-bold cursor-pointer disabled:opacity-50"
          >
            {sending ? "Sending..." : "Send reset link"}
            <ArrowRight className="w-4 h-4" />
          </button>

          {message && (
            <div
              className={`mt-3 text-[14px] min-h-[20px] ${
                isError ? "text-rose-300" : "text-[var(--mut)]"
              }`}
            >
              {message}
            </div>
          )}
        </form>

        <p className="hud-mono mt-5">
          Remembered it?{" "}
          <Link href="/login" className="text-[var(--acc)] hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
