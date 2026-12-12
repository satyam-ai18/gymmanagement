"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  Activity,
} from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/ui/PublicChrome";
import { Tilt3DCard } from "@/components/ui/Tilt3DCard";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const CAMERA_PRESETS = [
  { id: 0, code: "01", label: "Barbell" },
  { id: 1, code: "02", label: "Rack" },
  { id: 2, code: "03", label: "Kettlebells" },
  { id: 3, code: "04", label: "Arena" },
] as const;

const PREVIEW_TABS = [
  { id: "admin", label: "01 Admin Overview", tag: "GYM_ADMIN" },
  { id: "gate", label: "02 Gate QR", tag: "30S ROTATION" },
  { id: "member", label: "03 Member Portal", tag: "MOBILE PASS" },
] as const;

type PreviewTabId = (typeof PREVIEW_TABS)[number]["id"];

const CAPABILITIES = [
  {
    code: "01",
    icon: ShieldCheck,
    title: "Tenant-Isolated Core",
    desc: "Every member, payment, and attendance record is strictly scoped to your verified gym_id on the server.",
    meta: "POSTGRES + JWT",
  },
  {
    code: "02",
    icon: QrCode,
    title: "30s Rotating Gate QR",
    desc: "Signed ENTRY and EXIT tokens refresh every 30 seconds at your reception tablet, blocking screenshot sharing.",
    meta: "JOSE + 100M GPS",
  },
  {
    code: "03",
    icon: CreditCard,
    title: "UPI, Cash & Plan Billing",
    desc: "Track renewals, partial dues, and GST-ready revenue ledgers without spreadsheets or manual reconciliation.",
    meta: "LIVE LEDGER",
  },
  {
    code: "04",
    icon: Dumbbell,
    title: "Trainer & Member Portals",
    desc: "Generate one-time onboarding credentials for members and trainers to view workouts, diets, and streaks.",
    meta: "ROLE PORTALS",
  },
  {
    code: "05",
    icon: Activity,
    title: "Live Floor Occupancy",
    desc: "See who is inside the gym right now, average session duration, and front-desk fallback check-in.",
    meta: "REAL-TIME",
  },
  {
    code: "06",
    icon: Lock,
    title: "TOTP Super Admin",
    desc: "Hardware/authenticator 2FA, immutable audit logs, and instant gym suspend or activate controls.",
    meta: "AUDIT TRAIL",
  },
];

const GATE_STEPS = [
  {
    step: "01",
    title: "Display Gate Terminal",
    desc: "Open /dashboard/gate on any reception tablet or wall screen. ENTRY and EXIT QRs rotate every 30 seconds.",
  },
  {
    step: "02",
    title: "Member Scans at Door",
    desc: "Logged-in members and trainers scan via phone camera or their dashboard scanner in under two seconds.",
  },
  {
    step: "03",
    title: "GPS & Plan Verification",
    desc: "Server validates signature, 30s window, 100m gym radius, and active membership before opening the visit.",
  },
  {
    step: "04",
    title: "Live Roster Updated",
    desc: "Reception occupancy, member visit streaks, and immutable audit_logs update instantaneously.",
  },
];

const ROLES = [
  {
    role: "Super Admin",
    route: "/admin",
    desc: "Platform-wide governance, TOTP 2FA login, gym onboarding, and instant suspension control.",
  },
  {
    role: "Gym Admin",
    route: "/dashboard",
    desc: "Full club command: members, plans, billing, gate QR screen, trainers, and P&L reports.",
  },
  {
    role: "Trainer",
    route: "/dashboard/workouts",
    desc: "Dedicated login to assign workout splits, diet plans, and log floor attendance via QR.",
  },
  {
    role: "Member",
    route: "/member",
    desc: "Personal pass, days remaining, workout & diet schedule, leaderboard rank, and gate scanner.",
  },
];

const FAQS = [
  {
    q: "Can members share a screenshot of the Gate QR with friends?",
    a: "No. Each ENTRY and EXIT QR carries a cryptographic token tied to a 30-second window, today's date, your gym_id, and a 100-meter GPS geofence check.",
  },
  {
    q: "How do members and trainers get their login credentials?",
    a: "When an admin enrolls a member or adds a trainer, GYMTRIX generates a temporary password (stored only as a bcrypt hash) and a ready-to-copy invite message. On first sign-in, they must set their own password.",
  },
  {
    q: "What happens if a member forgets their phone at reception?",
    a: "Front-desk staff can always check members in and out manually from the Attendance page using name or member code.",
  },
  {
    q: "Is each gym's data separated from other gyms on the platform?",
    a: "Yes. Every database query in the gym dashboard and member portal is scoped by gym_id extracted from the verified server session cookie—never from client parameters.",
  },
];

export default function LandingPageClient({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState(0);
  const [activeTab, setActiveTab] = useState<PreviewTabId>("admin");
  const [qrSecondsLeft, setQrSecondsLeft] = useState(24);

  useEffect(() => {
    const id = window.setInterval(() => {
      setQrSecondsLeft((s) => (s <= 1 ? 30 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handlePresetClick = (index: number) => {
    setActivePreset(index);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("gymtrix-camera-preset", { detail: { index } })
      );
    }
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from(".hero-stagger", {
          y: 26,
          opacity: 0,
          duration: 0.85,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform",
        });

        gsap.utils.toArray<HTMLElement>(".reveal-block").forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.75,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>(".parallax-photo").forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.0 },
            {
              scale: 1.08,
              ease: "none",
              scrollTrigger: {
                trigger: img,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        });
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      className="relative z-10 min-h-screen w-full overflow-x-clip text-[#f5f6f8]"
    >
      <PublicHeader />

      {/* 01 // HERO OVER LIVE 3D STUDIO */}
      <section
        data-floor="0"
        className="relative min-h-[92vh] sm:min-h-screen flex flex-col justify-between px-4 sm:px-8 lg:px-14 pt-24 sm:pt-32 pb-8 sm:pb-12 max-w-[1400px] mx-auto"
      >
        <div className="max-w-lg pt-4 sm:pt-10">
          <div className="hero-stagger inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#0c0e13]/80 border border-white/[0.1] backdrop-blur-md mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
            <span className="hud-mono text-[10px] tracking-[0.22em] text-[#8e95a5] uppercase">
              GYMTRIX STUDIO // V8 PLATFORM
            </span>
          </div>

          <h1 className="hero-stagger text-[clamp(2.5rem,6.2vw,5.1rem)] font-bold leading-[0.95] tracking-[-0.04em] text-[#f5f6f8]">
            Precision control
            <br />
            <span className="em-grad">for serious gyms.</span>
          </h1>

          <p className="hero-stagger mt-6 text-base sm:text-lg text-[#9aa1b2] max-w-md leading-relaxed">
            Members, 30-second rotating Gate QR check-ins, UPI billing, trainer
            programs, and tenant-isolated dashboards—unified inside one
            high-contrast workspace.
          </p>

          <div className="hero-stagger mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href={isAuthenticated ? "/dashboard" : "/register"}
              className="btn-sweep inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#f5f6f8] text-[#060709] font-semibold text-sm tracking-tight hover:bg-[#e2e8f0] transition-colors"
            >
              <span>
                {isAuthenticated ? "Open Dashboard" : "Open your gym account"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-[#0c0e13]/85 border border-white/[0.14] backdrop-blur-md text-[#f5f6f8] font-medium text-sm hover:border-white/30 hover:bg-[#141821] transition-colors"
            >
              Sign in to club
            </Link>
          </div>
        </div>

        {/* Bottom HUD: Scroll Cue + Interactive 3D Camera Preset Switcher */}
        <div className="hero-stagger mt-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-white/[0.08] pt-5">
          <div className="flex items-center gap-4">
            <span className="hud-mono text-[11px] tracking-[0.2em] text-[#8e95a5]">
              01 / 07
            </span>
            <span className="h-3 w-px bg-white/15" />
            <span className="hud-mono text-[11px] tracking-[0.18em] text-[#8e95a5]">
              LIVE 3D STUDIO STAGE
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#0c0e13]/85 border border-white/[0.1] backdrop-blur-xl p-1.5 rounded-lg">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 hud-mono text-[10px] tracking-[0.16em] text-[#8e95a5]">
              <Camera className="w-3 h-3 text-[#38bdf8]" />
              CAMERA
            </span>
            {CAMERA_PRESETS.map((preset) => {
              const active = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.id)}
                  className={`hud-mono text-[11px] px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${
                    active
                      ? "bg-[#f5f6f8] text-[#060709] font-semibold"
                      : "text-[#8e95a5] hover:text-[#f5f6f8] hover:bg-white/[0.06]"
                  }`}
                >
                  {preset.code} {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 02 // INTERACTIVE LIVE PRODUCT PREVIEW */}
      <section
        data-floor="1"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="reveal-block flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
              02 // INTERACTIVE WORKSPACE
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#f5f6f8]">
              One floor. Three live views.
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[#0c0e13]/85 border border-white/[0.1] backdrop-blur-xl p-1.5 rounded-lg">
            {PREVIEW_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`hud-mono text-[11px] px-3.5 py-2 rounded-md transition-all cursor-pointer ${
                    active
                      ? "bg-[#f5f6f8] text-[#060709] font-semibold"
                      : "text-[#8e95a5] hover:text-[#f5f6f8] hover:bg-white/[0.06]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="reveal-block rounded-2xl bg-[#0c0e13]/82 border border-white/[0.1] backdrop-blur-2xl shadow-[0_32px_90px_rgba(0,0,0,0.65)] overflow-hidden">
          {/* Top Window Chrome */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]/80" />
              <span className="ml-3 hud-mono text-[11px] text-[#8e95a5]">
                gymtrix.app /{" "}
                {activeTab === "admin"
                  ? "dashboard"
                  : activeTab === "gate"
                  ? "dashboard/gate"
                  : "member"}
              </span>
            </div>
            <span className="hud-mono text-[10px] tracking-[0.18em] text-[#38bdf8]">
              {PREVIEW_TABS.find((t) => t.id === activeTab)?.tag}
            </span>
          </div>

          {/* Tab Content */}
          <div className="p-5 sm:p-8">
            {activeTab === "admin" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {[
                    { k: "Active Members", v: "418", d: "+14 this week" },
                    { k: "Inside Gym Now", v: "37", d: "Live via Gate QR" },
                    { k: "Monthly Revenue", v: "₹4.82L", d: "UPI & Card" },
                    { k: "Expiring in 7d", v: "19", d: "Auto reminders" },
                  ].map((stat) => (
                    <div
                      key={stat.k}
                      className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                    >
                      <p className="hud-mono text-[10px] text-[#8e95a5] uppercase tracking-wider">
                        {stat.k}
                      </p>
                      <p className="mt-2 text-2xl font-bold text-[#f5f6f8]">
                        {stat.v}
                      </p>
                      <p className="mt-1 text-xs text-[#38bdf8]">{stat.d}</p>
                    </div>
                  ))}

                  <div className="col-span-2 sm:col-span-4 p-4 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                    <div className="flex items-center justify-between mb-3">
                      <span className="hud-mono text-[11px] text-[#8e95a5]">
                        RECENT GATE CHECK-INS
                      </span>
                      <span className="hud-mono text-[10px] text-[#38bdf8]">
                        SCOPED BY GYM_ID
                      </span>
                    </div>
                    <div className="space-y-2.5 text-sm">
                      {[
                        { name: "Aarav Sharma", code: "MEM-1042", time: "06:42 PM", mode: "QR_SCAN" },
                        { name: "Neha Kulkarni", code: "MEM-1089", time: "06:38 PM", mode: "QR_SCAN" },
                        { name: "Rohan Verma", code: "MEM-1017", time: "06:29 PM", mode: "FRONT_DESK" },
                      ].map((row) => (
                        <div
                          key={row.code}
                          className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#060709]/65 border border-white/[0.05]"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
                            <span className="font-medium text-[#f5f6f8]">{row.name}</span>
                            <span className="hud-mono text-[11px] text-[#8e95a5]">{row.code}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="hud-mono text-[10px] px-2 py-0.5 rounded bg-white/[0.06] text-[#9aa1b2]">
                              {row.mode}
                            </span>
                            <span className="hud-mono text-xs text-[#8e95a5]">{row.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 p-5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex flex-col justify-between">
                  <div>
                    <p className="hud-mono text-[11px] text-[#38bdf8] mb-2">
                      QUICK ACTIONS
                    </p>
                    <h3 className="text-lg font-semibold text-[#f5f6f8]">
                      Built for the front desk.
                    </h3>
                    <p className="mt-2 text-sm text-[#8e95a5] leading-relaxed">
                      Enroll a member with one-time login credentials, collect
                      UPI payments, or launch the 30-second Gate QR kiosk in one
                      click.
                    </p>
                  </div>
                  <div className="mt-6 flex flex-col gap-2.5">
                    <Link
                      href="/dashboard-preview"
                      className="inline-flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#f5f6f8] text-[#060709] font-semibold text-xs hover:bg-[#e2e8f0] transition-colors"
                    >
                      <span>Explore Full Dashboard Tour</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex items-center justify-between px-4 py-2.5 rounded-lg border border-white/[0.12] text-[#f5f6f8] font-medium text-xs hover:bg-white/[0.05]"
                    >
                      <span>Create Club Workspace</span>
                      <Sparkles className="w-3.5 h-3.5 text-[#38bdf8]" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "gate" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="p-6 rounded-xl bg-[#060709]/80 border border-white/[0.09] flex items-center justify-between gap-5">
                  <div>
                    <span className="hud-mono text-[10px] px-2.5 py-1 rounded bg-[#38bdf8]/15 text-[#38bdf8]">
                      ENTRY GATE
                    </span>
                    <h3 className="mt-3 text-xl font-bold text-[#f5f6f8]">
                      Scan to Check In
                    </h3>
                    <p className="mt-1.5 text-xs text-[#8e95a5]">
                      Rotates every 30s • 100m GPS verified • Single-use window
                    </p>
                    <div className="mt-4 hud-mono text-xs text-[#38bdf8]">
                      NEXT ROTATION IN {qrSecondsLeft}S
                    </div>
                    <div className="mt-2 h-1 w-40 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full bg-[#38bdf8] transition-all duration-1000 ease-linear"
                        style={{ width: `${(qrSecondsLeft / 30) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="w-28 h-28 shrink-0 rounded-xl bg-[#f5f6f8] p-2.5 flex items-center justify-center">
                    <QrCode className="w-full h-full text-[#060709]" />
                  </div>
                </div>

                <div className="p-6 rounded-xl bg-[#060709]/80 border border-white/[0.09] flex items-center justify-between gap-5">
                  <div>
                    <span className="hud-mono text-[10px] px-2.5 py-1 rounded bg-white/10 text-[#f5f6f8]">
                      EXIT GATE
                    </span>
                    <h3 className="mt-3 text-xl font-bold text-[#f5f6f8]">
                      Scan to Check Out
                    </h3>
                    <p className="mt-1.5 text-xs text-[#8e95a5]">
                      Closes open visit • Computes session stay • Logs audit
                    </p>
                    <div className="mt-4 flex items-center gap-1.5 hud-mono text-xs text-[#8e95a5]">
                      <MapPin className="w-3.5 h-3.5 text-[#38bdf8]" />
                      GEOFENCE: 100M ACTIVE
                    </div>
                  </div>
                  <div className="w-28 h-28 shrink-0 rounded-xl bg-[#f5f6f8] p-2.5 flex items-center justify-center">
                    <QrCode className="w-full h-full text-[#060709]" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "member" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-5 rounded-xl bg-[#060709]/75 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#8e95a5]">
                    ACTIVE PLAN
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#f5f6f8]">
                    Quarterly Pro
                  </p>
                  <p className="mt-1 text-xs text-[#38bdf8]">
                    46 days remaining • Verified
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#060709]/75 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#8e95a5]">
                    TODAY&apos;S SPLIT
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#f5f6f8]">
                    Upper Push
                  </p>
                  <p className="mt-1 text-xs text-[#9aa1b2]">
                    6 exercises • Coach Vikram
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#060709]/75 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#8e95a5]">
                    MONTHLY VISITS
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#38bdf8]">
                    18 Sessions
                  </p>
                  <p className="mt-1 text-xs text-[#9aa1b2]">
                    Club Rank #4 this month
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 03 // 6 CAPABILITIES TILT3D BENTO */}
      <section
        data-floor="2"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="reveal-block max-w-2xl mb-12">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
            03 // ARCHITECTURE
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#f5f6f8]">
            Engineered for real gym operations.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <Tilt3DCard
                key={item.code}
                maxTilt={7}
                className="reveal-block rounded-2xl bg-[#0c0e13]/78 border border-white/[0.09] backdrop-blur-xl p-6 flex flex-col justify-between min-h-[220px] hover:border-[#38bdf8]/45 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="w-10 h-10 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#38bdf8]">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="hud-mono text-[10px] tracking-[0.18em] text-[#8e95a5]">
                      {item.code} // {item.meta}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#f5f6f8]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#8e95a5] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Tilt3DCard>
            );
          })}
        </div>
      </section>

      {/* 04 // 4-STEP GATE QR FLOW */}
      <section
        data-floor="3"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="reveal-block max-w-2xl mb-12">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
            04 // GATE SECURITY FLOW
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#f5f6f8]">
            Zero proxy check-ins.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {GATE_STEPS.map((s) => (
            <div
              key={s.step}
              className="reveal-block p-6 rounded-2xl bg-[#0c0e13]/78 border border-white/[0.08] backdrop-blur-xl"
            >
              <span className="hud-mono text-xs text-[#38bdf8] tracking-[0.2em]">
                STEP {s.step}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-[#f5f6f8]">
                {s.title}
              </h3>
              <p className="mt-2 text-sm text-[#8e95a5] leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 05 // SPLIT STUDIO PHOTOGRAPHY DEPTH REVEAL */}
      <section
        data-floor="4"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c0e13]">
              <img
                src="/assets/images/gym-interior.webp"
                alt="Gymtrix equipped training floor"
                className="parallax-photo w-full h-64 sm:h-80 object-cover"
                loading="lazy"
              />
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c0e13] mt-6">
              <img
                src="/assets/images/workout-strength.webp"
                alt="Strength training equipment"
                className="parallax-photo w-full h-64 sm:h-80 object-cover"
                loading="lazy"
              />
            </div>
          </div>

          <div className="lg:col-span-6 reveal-block">
            <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
              05 // BUILT FOR THE FLOOR
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#f5f6f8]">
              Software that stays out of the way until you need it.
            </h2>
            <p className="mt-4 text-base text-[#8e95a5] leading-relaxed">
              Whether you run a single strength studio or manage multiple
              branches, GYMTRIX keeps reception fast, billing transparent, and
              members accountable.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4">
              {[
                { k: "30s", v: "Signed QR window" },
                { k: "100m", v: "GPS gate radius" },
                { k: "4", v: "Verified RBAC roles" },
                { k: "100%", v: "Server gym_id scoping" },
              ].map((m) => (
                <div
                  key={m.v}
                  className="p-4 rounded-xl bg-[#0c0e13]/78 border border-white/[0.08] backdrop-blur-xl"
                >
                  <p className="text-2xl font-bold text-[#38bdf8]">{m.k}</p>
                  <p className="mt-1 text-xs text-[#9aa1b2]">{m.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 06 // ROLES & ACCESS + FAQ */}
      <section
        data-floor="5"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="reveal-block max-w-2xl mb-10">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
            06 // ROLE-BASED ACCESS
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#f5f6f8]">
            Every person sees only their lane.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-20">
          {ROLES.map((r) => (
            <Link
              key={r.role}
              href={r.route}
              className="reveal-block group p-5 rounded-2xl bg-[#0c0e13]/78 border border-white/[0.08] backdrop-blur-xl hover:border-[#38bdf8]/45 transition-colors"
            >
              <div className="flex items-center justify-between">
                <Users className="w-4 h-4 text-[#38bdf8]" />
                <span className="hud-mono text-[10px] text-[#8e95a5] group-hover:text-[#38bdf8]">
                  {r.route}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#f5f6f8]">
                {r.role}
              </h3>
              <p className="mt-2 text-sm text-[#8e95a5] leading-relaxed">
                {r.desc}
              </p>
            </Link>
          ))}
        </div>

        {/* FAQ */}
        <div className="reveal-block max-w-3xl">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
            FREQUENTLY ASKED
          </p>
          <h3 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#f5f6f8] mb-6">
            Common questions
          </h3>
          <div className="space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl bg-[#0c0e13]/82 border border-white/[0.08] backdrop-blur-xl px-5 py-4"
              >
                <summary className="flex items-center justify-between cursor-pointer list-none font-medium text-[#f5f6f8] text-sm sm:text-base">
                  <span>{item.q}</span>
                  <CheckCircle2 className="w-4 h-4 text-[#38bdf8] shrink-0 ml-4 opacity-70 group-open:opacity-100" />
                </summary>
                <p className="mt-3 text-sm text-[#8e95a5] leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 07 // CLOSING CTA */}
      <section
        data-floor="6"
        className="relative py-24 sm:py-32 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="reveal-block rounded-3xl bg-[#0c0e13]/88 border border-white/[0.1] backdrop-blur-2xl p-8 sm:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="hud-mono text-[11px] tracking-[0.22em] text-[#38bdf8] mb-3">
              07 // LAUNCH YOUR CLUB
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#f5f6f8]">
              Ready to run a tighter floor?
            </h2>
            <p className="mt-4 text-base text-[#8e95a5]">
              Create your gym workspace in under two minutes with isolated
              storage, Gate QR attendance, and member portals.
            </p>
          </div>
          <div className="flex flex-wrap gap-3.5">
            <Link
              href="/register"
              className="btn-sweep inline-flex items-center gap-2.5 px-7 py-4 rounded-md bg-[#f5f6f8] text-[#060709] font-semibold text-sm hover:bg-[#e2e8f0] transition-colors"
            >
              <span>Start Free Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-md border border-white/[0.14] text-[#f5f6f8] font-medium text-sm hover:bg-white/[0.06] transition-colors"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
