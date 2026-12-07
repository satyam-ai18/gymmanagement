"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Camera, X } from "lucide-react";

function extractToken(rawValue: string): string {
  const trimmed = rawValue.trim();
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      return url.searchParams.get("token") || trimmed;
    }
  } catch {
    // Fallback to raw token
  }
  return trimmed;
}

function ScanContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token") || "";

  const [manualToken, setManualToken] = useState(tokenParam);
  const [statusIcon, setStatusIcon] = useState("");
  const [statusTitle, setStatusTitle] = useState("Ready to scan");
  const [statusDetail, setStatusDetail] = useState(
    tokenParam
      ? "Verifying gate QR token..."
      : "Tap Scan with Camera and point at your gym's ENTRY or EXIT QR."
  );
  const [statusTone, setStatusTone] = useState<"neutral" | "ok" | "bad">("neutral");
  const [busy, setBusy] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (scanLoopRef.current) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const submitScan = useCallback(async (rawTok: string) => {
    const tok = extractToken(rawTok);
    if (!tok) return;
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
        body: JSON.stringify({ token: tok, ...coords }),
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
        data.action === "in" ? `Checked in at ${timeStr}` : `Checked out at ${timeStr}`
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

  const startCamera = useCallback(async () => {
    setCameraError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not available on this device/browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });

      type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
        detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
      };
      const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
        .BarcodeDetector;
      if (!Detector) {
        setCameraError(
          "Live QR decoding is not supported in this browser. Point your phone camera app at the Gate QR instead."
        );
        return;
      }

      const detector = new Detector({ formats: ["qr_code"] });
      const scanFrame = async () => {
        if (!streamRef.current) return;
        const vid = videoRef.current;
        if (vid && vid.readyState >= 2) {
          try {
            const codes = await detector.detect(vid);
            const raw = codes[0]?.rawValue;
            if (raw) {
              const tok = extractToken(raw);
              setManualToken(tok);
              stopCamera();
              submitScan(tok);
              return;
            }
          } catch {
            // Continue scanning frames
          }
        }
        scanLoopRef.current = requestAnimationFrame(scanFrame);
      };
      scanLoopRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError("Could not open camera. Please allow camera permission.");
      stopCamera();
    }
  }, [stopCamera, submitScan]);

  useEffect(() => {
    if (tokenParam) {
      setManualToken(tokenParam);
      submitScan(tokenParam);
    }
  }, [tokenParam, submitScan]);

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px] border border-[var(--line)] rounded-[24px] p-5 sm:p-6 bg-[color-mix(in_srgb,var(--bg)_86%,transparent)] backdrop-blur-[12px]">
        <div className="hud-mono text-[var(--acc)]">GYMTRIX // Gate Scanner</div>
        <h1 className="mt-1.5 mb-2 text-2xl font-bold text-[var(--fg)]">Scan the gym QR</h1>
        <p className="text-xs text-[var(--mut)] mb-4">
          Scan the admin Gate QR screen to Check In or Check Out (verified within 100m).
        </p>

        <div
          className={`p-5 rounded-[14px] border text-center min-h-[116px] flex flex-col justify-center ${
            statusTone === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10"
              : statusTone === "bad"
                ? "border-orange-500/40 bg-orange-500/10"
                : "border-[var(--line)] bg-white/[0.03]"
          }`}
        >
          {statusIcon && (
            <i
              className={`block text-[38px] not-italic leading-none mb-2 ${
                statusTone === "ok" ? "text-emerald-400" : "text-orange-400"
              }`}
            >
              {statusIcon}
            </i>
          )}
          <b
            className={`block text-[20px] sm:text-[22px] mb-1 ${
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

        {/* Camera QR Scanner */}
        <div className="mt-4">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="w-full inline-flex items-center justify-center gap-2 border border-[var(--acc)] text-[var(--acc)] rounded-[10px] py-3 text-xs font-bold uppercase tracking-[0.1em] cursor-pointer hover:bg-[var(--acc)] hover:text-[var(--acc-fg)] transition-colors"
            >
              <Camera className="w-4 h-4" />
              Scan with Camera
            </button>
          ) : (
            <div className="space-y-2">
              <div className="relative rounded-[12px] overflow-hidden border border-[var(--acc)] bg-black">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-56 object-cover"
                />
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label="Close camera"
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-[var(--mut)] text-center">
                Point camera at the ENTRY or EXIT QR on the gym gate screen.
              </p>
            </div>
          )}
          {cameraError && (
            <p className="mt-2 text-xs text-amber-300">{cameraError}</p>
          )}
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
            placeholder="Or paste QR token manually"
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
          <Link href="/dashboard" className="hover:text-[var(--fg)]">
            Trainer / Staff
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
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center hud-mono">
          Loading scanner...
        </div>
      }
    >
      <ScanContent />
    </Suspense>
  );
}
