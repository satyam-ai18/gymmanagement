"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CONTACT_CONFIG, PublicPageShell } from "@/components/ui/PublicChrome";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    setIsError(false);

    if (!name.trim() || !phone.trim()) {
      setIsError(true);
      setStatusMsg("Please add your name and phone.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), message: message.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || "Could not send message.");
        return;
      }
      setIsError(false);
      setStatusMsg(data.message || "Thanks! We will call you back soon.");
      setName("");
      setPhone("");
      setMessage("");
    } catch {
      setIsError(true);
      setStatusMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicPageShell>
      <div className="hud-mono">{"// Contact us"}</div>
      <h1 className="mt-3 mb-6 text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em] font-bold">
        Let’s talk <em className="not-italic text-[var(--acc)]">about your gym.</em>
      </h1>

      <div className="grid grid-cols-1 min-[801px]:grid-cols-2 gap-[40px] items-start">
        <div>
          <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-7 max-w-[520px]">
            Questions, a demo or help with setup? Write to us. We reply fast.
          </p>

          <div>
            <div className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
              <span className="hud-mono pt-1">00</span>
              <span>
                <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">Contact</h3>
                <p className="text-[15px] leading-[1.5] text-[var(--fg)] font-semibold">
                  {CONTACT_CONFIG.contactName}
                </p>
              </span>
            </div>

            <div className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
              <span className="hud-mono pt-1">01</span>
              <span>
                <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">Email</h3>
                <p className="text-[15px] leading-[1.5]">
                  <a href={`mailto:${CONTACT_CONFIG.email}`} className="text-[var(--acc)] hover:underline">
                    {CONTACT_CONFIG.email}
                  </a>
                </p>
              </span>
            </div>

            <div className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
              <span className="hud-mono pt-1">02</span>
              <span>
                <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">
                  Phone / WhatsApp
                </h3>
                <p className="text-[15px] leading-[1.5]">
                  <a href={CONTACT_CONFIG.phoneHref} className="text-[var(--acc)] hover:underline">
                    {CONTACT_CONFIG.phone}
                  </a>
                </p>
              </span>
            </div>

            <div className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
              <span className="hud-mono pt-1">03</span>
              <span>
                <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">Address</h3>
                <p className="text-[15px] leading-[1.5] text-[var(--mut)]">
                  {CONTACT_CONFIG.address}
                </p>
              </span>
            </div>

            <div className="grid grid-cols-[44px_1fr] py-[18px] border-t border-b border-[var(--line)]">
              <span className="hud-mono pt-1">04</span>
              <span>
                <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">Hours</h3>
                <p className="text-[15px] leading-[1.5] text-[var(--mut)]">
                  Mon–Sat, 9 am to 7 pm
                </p>
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[10px] p-[32px]"
        >
          <label className="block text-[14px] text-[var(--mut)]">
            Your name
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Phone
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <label className="block mt-4 text-[14px] text-[var(--mut)]">
            Message
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-transparent border border-[var(--line)] text-[var(--fg)] p-[13px] mt-[6px] focus:outline-none focus:border-[var(--acc)]"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 inline-flex items-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] border border-[var(--acc)] px-[22px] py-[14px] text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send message"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {statusMsg && (
            <p className={`hud-mono mt-4 ${isError ? "text-rose-400" : "text-[var(--acc)]"}`}>
              {statusMsg}
            </p>
          )}
        </form>
      </div>
    </PublicPageShell>
  );
}
