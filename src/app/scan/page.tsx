"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ScanContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token") || "";

  const [manualToken, setManualToken] = useState(tokenParam);
  const [statusIcon, setStatusIcon] = useState("");
  const [statusTitle, setStatusTitle] = useState("Ready to scan");
  const [statusDetail, setStatusDetail] = useState(
    tokenParam ? "Verifying gate QR token..." : "Open this page by scanning the gym ENTRY or EXIT QR."
  );
  const [statusTone, setStatusTone] = useState<"neutral" | "ok" | "bad">("neutral");
  const [busy, setBusy] = useState(false);

  const submitScan = useCallback(async (tok: string) => {
    if (!tok.trim()) return;
    setBusy(true);
    setStatusTone("neutral");
    setStatusIcon("");
    setStatusTitle("Checking location & QR...");
    setStatusDetail("Please wait...");

    let coords: { lat?: number; lng?: number } = {};
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      coords = await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => resolve({}),
          { enableHighAccuracy: true, timeout: 4000 }
        );
      });
    }

    try {
      const res = await fetch("/api/attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tok.trim(), ...coords }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusTone("bad");
        if (data.code === "plan_expired") {
          setStatusIcon("!");
          setStatusTitle("Plan expired");
          setStatusDetail("Please renew at the front desk to enter.");
        } else if (data.code === "already_inside") {
          setStatusIcon("i");
          setStatusTitle("Already inside");
          setStatusDetail("Scan the EXIT QR when you leave.");
        } else if (data.code === "too_far") {
          setStatusIcon("📍");
          setStatusTitle("Too far from the gym");
          setStatusDetail("Open this page again when you are at the gate.");
        } else {
          setStatusIcon("!");
          setStatusTitle(res.status === 401 ? "Sign in required" : "Scan blocked");
          setStatusDetail(data.error || "Could not verify QR.");
        }
        return;
      }

      const timeStr = new Date(data.timestamp || Date.now()).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });
      setStatusTone("ok");
      setStatusIcon("✓");
      setStatusTitle(
        data.action === "in"
          ? `Welcome, ${data.name || "Member"}`
          : `Goodbye, ${data.name || "Member"}`
      );
      setStatusDetail(
        data.action === "in"
          ? `Checked in at ${timeStr}`
          : `Checked out at ${timeStr}`
      );
    } catch {
      setStatusTone("bad");
      setStatusIcon("!");
      setStatusTitle("Network error");
      setStatusDetail("Could not reach the gym server.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (tokenParam) {
      setManualToken(tokenParam);
      submitScan(tokenParam);
    }
  }, [tokenParam, submitScan]);

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px] border border-[var(--line)] rounded-[28px] p-6 bg-[color-mix(in_srgb,var(--bg)_84%,transparent)] backdrop-blur-[12px]">
        <div className="hud-mono">Member phone // /scan</div>
        <h1 className="mt-1.5 mb-2 text-2xl font-bold text-[var(--fg)]">Scan the gym QR</h1>
        <p className="text-xs text-[var(--mut)] mb-4">
          Verified against today’s date, 30-second QR window, and gym location.
        </p>

        <div
          className={`p-6 rounded-[14px] border text-center min-h-[124px] flex flex-col justify-center ${
            statusTone === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10"
              : statusTone === "bad"
                ? "border-orange-500/40 bg-orange-500/10"
                : "border-[var(--line)] bg-white/[0.03]"
          }`}
        >
          {statusIcon && (
            <i
              className={`block text-[40px] not-italic leading-none mb-2 ${
                statusTone === "ok" ? "text-emerald-400" : "text-orange-400"
              }`}
            >
              {statusIcon}
            </i>
          )}
          <b
            className={`block text-[22px] mb-1 ${
              statusTone === "ok"
                ? "text-emerald-400"
                : statusTone === "bad"
                  ? "text-orange-400"
                  : "text-[var(--fg)]"
            }`}
          >
            {statusTitle}
          </b>
          <span className="text-sm text-[var(--mut)]">{statusDetail}</span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitScan(manualToken);
          }}
          className="mt-4 space-y-3"
        >
          <input
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Paste QR token if testing manually"
            className="w-full bg-transparent border border-[var(--line)] rounded-[10px] p-3 text-xs text-[var(--fg)]"
          />
          <button
            type="submit"
            disabled={busy || !manualToken.trim()}
            className="w-full bg-[var(--acc)] text-[var(--acc-fg)] rounded-[10px] py-3 text-xs font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-50"
          >
            {busy ? "Verifying..." : "Verify QR Scan"}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[var(--line)] flex justify-between text-xs hud-mono">
          <Link href="/member" className="text-[var(--acc)] hover:underline">
            My dashboard
          </Link>
          <Link href="/login" className="hover:text-[var(--fg)]">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ScanPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center hud-mono">Loading scanner...</div>}>
      <ScanContent />
    </Suspense>
  );
}
