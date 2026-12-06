"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";

export default function GateQrPage() {
  const [entryQr, setEntryQr] = useState("");
  const [exitQr, setExitQr] = useState("");
  const [entryToken, setEntryToken] = useState("");
  const [exitToken, setExitToken] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [error, setError] = useState("");

  const refreshQrs = useCallback(async () => {
    try {
      const res = await fetch("/api/gate/qr");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load Gate QR codes");
        return;
      }
      setError("");
      setEntryToken(data.entryToken);
      setExitToken(data.exitToken);
      setSecondsLeft(data.secondsRemaining ?? 30);
      setDateLabel(
        new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      );

      const origin = window.location.origin;
      const [inUrl, outUrl] = await Promise.all([
        QRCode.toDataURL(`${origin}/scan?token=${encodeURIComponent(data.entryToken)}`, {
          width: 204,
          margin: 1,
          color: { dark: "#000000", light: "#ffffff" },
        }),
        QRCode.toDataURL(`${origin}/scan?token=${encodeURIComponent(data.exitToken)}`, {
          width: 204,
          margin: 1,
          color: { dark: "#000000", light: "#ffffff" },
        }),
      ]);
      setEntryQr(inUrl);
      setExitQr(outUrl);
    } catch {
      setError("Network error loading Gate QR");
    }
  }, []);

  useEffect(() => {
    refreshQrs();
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          refreshQrs();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [refreshQrs]);

  return (
    <div className="max-w-[1000px] mx-auto pb-12">
      <div className="hud-mono">Gate tablet // /dashboard/gate</div>
      <h1 className="mt-1.5 mb-2 text-[clamp(26px,3.2vw,38px)] font-bold tracking-[-0.02em] text-[var(--fg)]">
        Scan to enter or leave
      </h1>
      <p className="text-[var(--mut)] mb-6 leading-[1.5]">
        Keep this screen on a tablet at the gate. Today’s date is inside the QR, and the QR changes
        every 30 seconds. Entry and Exit are two different QR codes.
      </p>

      {error && (
        <div className="border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300 mb-4 rounded-[12px]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-[12px] p-5 text-center">
          <span className="inline-block px-3.5 py-1 rounded-full font-bold tracking-[0.1em] text-xs bg-emerald-500/15 text-emerald-400">
            ENTRY
          </span>
          <div className="my-3 flex justify-center">
            <div className="bg-white p-3 rounded-[12px] min-w-[204px] min-h-[204px] flex items-center justify-center">
              {entryQr ? (
                <img src={entryQr} alt="Entry QR code" width={180} height={180} />
              ) : (
                <span className="text-xs text-zinc-500">Generating QR...</span>
              )}
            </div>
          </div>
          <div className="hud-mono">{dateLabel}</div>
          <div className="mt-2 text-[10px] break-all text-[var(--mut)] font-mono">
            {entryToken ? `${entryToken.slice(0, 48)}...` : ""}
          </div>
        </div>

        <div className="glass-card rounded-[12px] p-5 text-center">
          <span className="inline-block px-3.5 py-1 rounded-full font-bold tracking-[0.1em] text-xs bg-orange-500/15 text-orange-400">
            EXIT
          </span>
          <div className="my-3 flex justify-center">
            <div className="bg-white p-3 rounded-[12px] min-w-[204px] min-h-[204px] flex items-center justify-center">
              {exitQr ? (
                <img src={exitQr} alt="Exit QR code" width={180} height={180} />
              ) : (
                <span className="text-xs text-zinc-500">Generating QR...</span>
              )}
            </div>
          </div>
          <div className="hud-mono">
            Changes in <b className="text-[var(--acc)]">{secondsLeft}</b> sec
          </div>
          <div className="mt-2 text-[10px] break-all text-[var(--mut)] font-mono">
            {exitToken ? `${exitToken.slice(0, 48)}...` : ""}
          </div>
        </div>
      </div>
    </div>
  );
}
