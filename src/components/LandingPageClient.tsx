"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Camera,
  ClipboardList,
  CreditCard,
  Dumbbell,
  MessageSquare,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  Utensils,
} from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/ui/PublicChrome";
import { Tilt3DCard } from "@/components/ui/Tilt3DCard";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const EQUIPMENT_VIEWS = [
  { id: 0, code: "01", label: "Floor Overview" },
  { id: 1, code: "02", label: "Squat Rack" },
  { id: 2, code: "03", label: "Cable Tower" },
  { id: 3, code: "04", label: "Treadmills" },
] as const;

const REAL_MODULES = [
  {
    id: "members",
    num: "01",
    name: "Member Management",
    route: "/dashboard/members",
    icon: Users,
    summary:
      "Enroll members, generate one-time login credentials, track expiry dates, and manage member profiles.",
  },
  {
    id: "plans",
    num: "02",
    name: "Membership Plans",
    route: "/dashboard/plans",
    icon: ShieldCheck,
    summary:
      "Configure gym-specific monthly, quarterly, and annual plans with custom pricing and durations.",
  },
  {
    id: "attendance",
    num: "03",
    name: "Attendance Tracking",
    route: "/dashboard/attendance",
    icon: QrCode,
    summary:
      "30-second rotating ENTRY/EXIT Gate QR codes with 100m GPS verification plus front-desk fallback.",
  },
  {
    id: "payments",
    num: "04",
    name: "Payment Management",
    route: "/dashboard/payments",
    icon: CreditCard,
    summary:
      "Record UPI, cash, and card collections tied directly to member renewals and club revenue.",
  },
  {
    id: "trainers",
    num: "05",
    name: "Trainers",
    route: "/dashboard/trainers",
    icon: Dumbbell,
    summary:
      "Manage coaching staff, create trainer login credentials, and track trainer floor attendance.",
  },
  {
    id: "workouts",
    num: "06",
    name: "Workout Plans",
    route: "/dashboard/workouts",
    icon: ClipboardList,
    summary:
      "Build structured training splits and assign daily workouts visible inside each member's portal.",
  },
  {
    id: "diets",
    num: "07",
    name: "Diet Plans",
    route: "/dashboard/diets",
    icon: Utensils,
    summary:
      "Assign nutrition and meal schedules tailored to member goals alongside their workout plan.",
  },
  {
    id: "enquiries",
    num: "08",
    name: "Enquiries",
    route: "/dashboard/enquiries",
    icon: MessageSquare,
    summary:
      "Capture walk-in and website contact leads and follow up before converting them to active members.",
  },
  {
    id: "expenses",
    num: "09",
    name: "Expenses",
    route: "/dashboard/expenses",
    icon: Receipt,
    summary:
      "Log equipment maintenance, rent, utilities, and staff expenses per gym_id for accurate net margin.",
  },
  {
    id: "reports",
    num: "10",
    name: "Reports",
    route: "/dashboard/reports",
    icon: BarChart3,
    summary:
      "Review revenue vs. expenses, active retention, and monthly attendance analytics in one view.",
  },
  {
    id: "settings",
    num: "11",
    name: "Settings",
    route: "/dashboard/settings",
    icon: Settings,
    summary:
      "Configure gym location coordinates for Gate QR geofencing, club details, and staff permissions.",
  },
] as const;

const DASHBOARD_TABS = [
  { id: "overview", label: "Admin Overview", route: "/dashboard" },
  { id: "gate", label: "Gate QR Terminal", route: "/dashboard/gate" },
  { id: "member", label: "Member Portal", route: "/member" },
  { id: "reports", label: "Reports & P&L", route: "/dashboard/reports" },
] as const;

type DashboardTabId = (typeof DASHBOARD_TABS)[number]["id"];

export default function LandingPageClient({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [equipView, setEquipView] = useState(0);
  const [activeMod, setActiveMod] = useState<string>("members");
  const [dashTab, setDashTab] = useState<DashboardTabId>("overview");
  const [qrSecondsLeft, setQrSecondsLeft] = useState(24);

  useEffect(() => {
    const id = window.setInterval(() => {
      setQrSecondsLeft((s) => (s <= 1 ? 30 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleEquipmentFocus = (index: number) => {
    setEquipView(index);
    window.dispatchEvent(
      new CustomEvent("gymtrix-camera-preset", { detail: { index } })
    );
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from(".hero-stagger", {
          y: 22,
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
        });

        gsap.utils.toArray<HTMLElement>(".tour-reveal").forEach((el) => {
          gsap.from(el, {
            y: 24,
            opacity: 0,
            duration: 0.75,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              once: true,
            },
          });
        });
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const selectedModule =
    REAL_MODULES.find((m) => m.id === activeMod) ?? REAL_MODULES[0];

  return (
    <div
      ref={rootRef}
      className="relative z-10 min-h-screen w-full overflow-x-clip text-[#F2F4F5]"
    >
      <PublicHeader />

      {/* SCENE 01 // GYM ENTRANCE */}
      <section
        data-floor="0"
        className="relative min-h-screen flex flex-col justify-between px-4 sm:px-8 lg:px-14 pt-24 sm:pt-32 pb-10 max-w-[1400px] mx-auto"
      >
        <div className="max-w-lg pt-4 sm:pt-10">
          <div className="hero-stagger inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#191E25]/85 border border-white/[0.1] backdrop-blur-md mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#B9F43A]" />
            <span className="hud-mono text-[10px] tracking-[0.22em] text-[#75B8CF]">
              SCENE 01 // GYM ENTRANCE
            </span>
          </div>

          <h1 className="hero-stagger text-[clamp(2.5rem,6vw,4.9rem)] font-bold leading-[0.96] tracking-[-0.035em] text-[#F2F4F5]">
            Step inside the
            <br />
            <span className="em-grad">modern gym floor.</span>
          </h1>

          <p className="hero-stagger mt-5 text-base sm:text-lg text-[#9aa3ae] max-w-md leading-relaxed">
            Scroll to walk through the GYMTRIX architectural studio—from
            automatic glass entrance doors and active training zones to the live
            management platform running the club.
          </p>

          <div className="hero-stagger mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href={isAuthenticated ? "/dashboard" : "/register"}
              className="btn-sweep inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#B9F43A] text-[#111419] font-semibold text-sm tracking-tight hover:bg-[#c8f75e] transition-colors"
            >
              <span>
                {isAuthenticated ? "Open Dashboard" : "Open your gym account"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-[#191E25]/85 border border-white/[0.14] backdrop-blur-md text-[#F2F4F5] font-medium text-sm hover:border-[#75B8CF]/50 transition-colors"
            >
              Sign in to club
            </Link>
          </div>
        </div>

        <div className="hero-stagger flex items-center justify-between border-t border-white/[0.1] pt-5">
          <div className="flex items-center gap-4">
            <span className="hud-mono text-[11px] tracking-[0.2em] text-[#75B8CF]">
              01 / 07
            </span>
            <span className="h-3 w-px bg-white/15" />
            <span className="hud-mono text-[11px] tracking-[0.18em] text-[#9aa3ae]">
              SCROLL TO OPEN DOORS & ENTER
            </span>
          </div>
          <span className="hidden sm:inline-block hud-mono text-[11px] text-[#9aa3ae]">
            WEBGL 3D TOUR
          </span>
        </div>
      </section>

      {/* SCENE 02 // ENTERING THE GYM (CORRIDOR & RECEPTION) */}
      <section
        data-floor="1"
        className="relative min-h-[85vh] flex items-end pb-16 sm:pb-24 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="tour-reveal max-w-lg rounded-2xl bg-[#191E25]/82 border border-white/[0.1] backdrop-blur-xl p-6 sm:p-8">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#75B8CF] mb-2">
            02 // RECEPTION & ENTRY CORRIDOR
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F2F4F5]">
            Frictionless arrival at reception.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#9aa3ae] leading-relaxed">
            As members walk past the reception desk, rotating 30-second Gate QR
            terminals verify active plans and 100m GPS proximity before opening
            their session.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#B9F43A] hover:underline"
            >
              <span>See Gate QR workflow</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* SCENE 03 // EQUIPMENT SHOWCASE */}
      <section
        data-floor="2"
        className="relative min-h-[90vh] flex flex-col justify-between py-20 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="tour-reveal max-w-lg rounded-2xl bg-[#191E25]/82 border border-white/[0.1] backdrop-blur-xl p-6 sm:p-8">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#75B8CF] mb-2">
            03 // EQUIPMENT FLOOR
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F2F4F5]">
            Built for strength & conditioning floors.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#9aa3ae] leading-relaxed">
            Inspect the commercial strength zone—squat racks, calibrated
            barbells, dumbbell racks, dual-stack cable towers, benches,
            kettlebells, and treadmills.
          </p>
        </div>

        <div className="tour-reveal mt-10 flex flex-wrap items-center gap-2 self-start bg-[#191E25]/88 border border-white/[0.1] backdrop-blur-xl p-2 rounded-xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 hud-mono text-[10px] tracking-[0.16em] text-[#75B8CF]">
            <Camera className="w-3.5 h-3.5" />
            FOCUS ZONE
          </span>
          {EQUIPMENT_VIEWS.map((view) => {
            const active = equipView === view.id;
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => handleEquipmentFocus(view.id)}
                className={`hud-mono text-[11px] px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  active
                    ? "bg-[#B9F43A] text-[#111419] font-semibold"
                    : "text-[#9aa3ae] hover:text-[#F2F4F5] hover:bg-white/[0.06]"
                }`}
              >
                {view.code} {view.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* SCENE 04 // TRAINING & COACHING FLOOR (REAL PHOTOGRAPHY + METRICS) */}
      <section
        data-floor="3"
        className="relative min-h-[85vh] flex items-center py-20 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="tour-reveal w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#191E25]">
              <img
                src="/assets/images/workout-strength.webp"
                alt="Strength training on the commercial gym floor"
                className="w-full h-64 sm:h-80 object-cover"
                loading="lazy"
              />
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#191E25] mt-6">
              <img
                src="/assets/images/trainer-coaching.webp"
                alt="Personal trainer coaching member on the floor"
                className="w-full h-64 sm:h-80 object-cover"
                loading="lazy"
              />
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-[#191E25]/85 border border-white/[0.1] backdrop-blur-xl p-6 sm:p-8">
            <p className="hud-mono text-[11px] tracking-[0.22em] text-[#75B8CF] mb-2">
              04 // ACTIVE TRAINING & COACHING
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#F2F4F5]">
              Live occupancy, trainers, and member consistency.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#9aa3ae] leading-relaxed">
              Every member on the floor checks in via rotating Gate QR, follows
              trainer workout splits and diet plans, and builds verified
              attendance streaks.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-4">
              <div>
                <p className="text-lg font-bold text-[#B9F43A]">30s</p>
                <p className="text-xs text-[#9aa3ae]">QR window</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#75B8CF]">100m</p>
                <p className="text-xs text-[#9aa3ae]">GPS check</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#F2F4F5]">100%</p>
                <p className="text-xs text-[#9aa3ae]">gym_id scoped</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SCENE 05 // ALL 11 REAL GYM MANAGEMENT MODULES */}
      <section
        data-floor="4"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="tour-reveal max-w-2xl mb-10">
          <p className="hud-mono text-[11px] tracking-[0.22em] text-[#75B8CF] mb-2">
            05 // GYMTRIX SOFTWARE MODULES
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F2F4F5]">
            Eleven integrated club modules.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#9aa3ae]">
            Every operational workflow built into GYMTRIX—select any module to
            inspect its workspace route.
          </p>
        </div>

        <div className="tour-reveal grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REAL_MODULES.map((mod) => {
              const Icon = mod.icon;
              const active = activeMod === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveMod(mod.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer backdrop-blur-xl ${
                    active
                      ? "bg-[#242A32]/90 border-[#B9F43A]/60"
                      : "bg-[#191E25]/80 border-white/[0.08] hover:border-[#75B8CF]/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2.5 font-semibold text-sm text-[#F2F4F5]">
                      <Icon
                        className={`w-4 h-4 ${
                          active ? "text-[#B9F43A]" : "text-[#75B8CF]"
                        }`}
                      />
                      {mod.name}
                    </span>
                    <span className="hud-mono text-[10px] text-[#9aa3ae]">
                      {mod.num}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <Tilt3DCard
              maxTilt={6}
              className="h-full rounded-2xl bg-[#191E25]/88 border border-white/[0.1] backdrop-blur-2xl p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="hud-mono text-[10px] px-2.5 py-1 rounded bg-[#242A32] text-[#75B8CF]">
                    MODULE {selectedModule.num}
                  </span>
                  <span className="hud-mono text-[11px] text-[#9aa3ae]">
                    {selectedModule.route}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-[#F2F4F5]">
                  {selectedModule.name}
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#9aa3ae] leading-relaxed">
                  {selectedModule.summary}
                </p>
              </div>

              <div className="mt-8 pt-5 border-t border-white/[0.08] flex items-center justify-between">
                <Link
                  href={isAuthenticated ? selectedModule.route : "/login"}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#B9F43A] text-[#111419] font-semibold text-xs hover:bg-[#c8f75e] transition-colors"
                >
                  <span>
                    {isAuthenticated ? "Open Module" : "Sign in to Access"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/features"
                  className="hud-mono text-[11px] text-[#75B8CF] hover:underline"
                >
                  All Features →
                </Link>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* SCENE 06 // DASHBOARD SHOWCASE */}
      <section
        data-floor="5"
        className="relative py-20 sm:py-28 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="tour-reveal flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="hud-mono text-[11px] tracking-[0.22em] text-[#75B8CF] mb-2">
              06 // REAL APPLICATION SHOWCASE
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F2F4F5]">
              Inside the GYMTRIX console.
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[#191E25]/88 border border-white/[0.1] backdrop-blur-xl p-1.5 rounded-lg">
            {DASHBOARD_TABS.map((t) => {
              const active = dashTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDashTab(t.id)}
                  className={`hud-mono text-[11px] px-3 py-2 rounded-md transition-colors cursor-pointer ${
                    active
                      ? "bg-[#B9F43A] text-[#111419] font-semibold"
                      : "text-[#9aa3ae] hover:text-[#F2F4F5]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="tour-reveal rounded-2xl bg-[#191E25]/86 border border-white/[0.1] backdrop-blur-2xl overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.55)]">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] bg-[#111419]/70">
            <span className="hud-mono text-[11px] text-[#9aa3ae]">
              {DASHBOARD_TABS.find((t) => t.id === dashTab)?.route}
            </span>
            <Link
              href="/dashboard-preview"
              className="hud-mono text-[10px] text-[#75B8CF] hover:underline"
            >
              OPEN FULL PREVIEW →
            </Link>
          </div>

          <div className="p-6 sm:p-8">
            {dashTab === "overview" && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { label: "Members Directory", route: "/dashboard/members", note: "Plans, codes & status" },
                  { label: "Today's Attendance", route: "/dashboard/attendance", note: "Inside now & history" },
                  { label: "Payments & Dues", route: "/dashboard/payments", note: "UPI, cash & receipts" },
                  { label: "Expenses & Reports", route: "/dashboard/reports", note: "Monthly P&L summary" },
                ].map((card) => (
                  <Link
                    key={card.route}
                    href={isAuthenticated ? card.route : "/dashboard-preview"}
                    className="p-5 rounded-xl bg-[#111419]/80 border border-white/[0.08] hover:border-[#75B8CF]/50 transition-colors"
                  >
                    <Activity className="w-4 h-4 text-[#75B8CF] mb-3" />
                    <h3 className="font-semibold text-[#F2F4F5] text-base">
                      {card.label}
                    </h3>
                    <p className="mt-1 text-xs text-[#9aa3ae]">{card.note}</p>
                    <p className="mt-3 hud-mono text-[10px] text-[#B9F43A]">
                      {card.route}
                    </p>
                  </Link>
                ))}
              </div>
            )}

            {dashTab === "gate" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-xl bg-[#111419]/85 border border-white/[0.08] flex items-center justify-between gap-4">
                  <div>
                    <span className="hud-mono text-[10px] text-[#B9F43A]">
                      ENTRY QR // /dashboard/gate
                    </span>
                    <h3 className="mt-2 text-xl font-bold text-[#F2F4F5]">
                      30s Rotating Gate Check-In
                    </h3>
                    <p className="mt-1 text-xs text-[#9aa3ae]">
                      Signed JWT token • 100m GPS check • Refresh in {qrSecondsLeft}s
                    </p>
                  </div>
                  <div className="w-24 h-24 rounded-lg bg-[#F2F4F5] p-2 shrink-0">
                    <QrCode className="w-full h-full text-[#111419]" />
                  </div>
                </div>
                <div className="p-6 rounded-xl bg-[#111419]/85 border border-white/[0.08] flex items-center justify-between gap-4">
                  <div>
                    <span className="hud-mono text-[10px] text-[#75B8CF]">
                      SCANNER // /scan
                    </span>
                    <h3 className="mt-2 text-xl font-bold text-[#F2F4F5]">
                      Member & Trainer Scan Flow
                    </h3>
                    <p className="mt-1 text-xs text-[#9aa3ae]">
                      Verifies membership expiry, blocks duplicate entry, logs audit_logs.
                    </p>
                  </div>
                  <div className="w-24 h-24 rounded-lg bg-[#F2F4F5] p-2 shrink-0">
                    <QrCode className="w-full h-full text-[#111419]" />
                  </div>
                </div>
              </div>
            )}

            {dashTab === "member" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-[#111419]/85 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#75B8CF]">
                    /member // MEMBERSHIP
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-[#F2F4F5]">
                    Plan & Days Remaining
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa3ae]">
                    Scoped strictly to the signed-in member_id and gym_id.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#111419]/85 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#75B8CF]">
                    /member // WORKOUT & DIET
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-[#F2F4F5]">
                    Today&apos;s Assigned Schedule
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa3ae]">
                    View assigned trainer, workout split, and daily diet plan.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#111419]/85 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#75B8CF]">
                    /member // ATTENDANCE
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-[#F2F4F5]">
                    Visit Calendar & Rank
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa3ae]">
                    Track monthly visits, payment receipts, and club leaderboard rank.
                  </p>
                </div>
              </div>
            )}

            {dashTab === "reports" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-[#111419]/85 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#75B8CF]">REVENUE</p>
                  <h3 className="mt-2 text-lg font-semibold text-[#F2F4F5]">
                    Plan Collections Ledger
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa3ae]">
                    Aggregated directly from verified gym_id payments table.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#111419]/85 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#75B8CF]">EXPENSES</p>
                  <h3 className="mt-2 text-lg font-semibold text-[#F2F4F5]">
                    Club Operating Costs
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa3ae]">
                    Track rent, equipment, and payroll alongside collections.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#111419]/85 border border-white/[0.08]">
                  <p className="hud-mono text-[10px] text-[#75B8CF]">SECURITY</p>
                  <h3 className="mt-2 text-lg font-semibold text-[#F2F4F5]">
                    Audit Trail & Super Admin
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa3ae]">
                    Every scan and admin action recorded in audit_logs.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SCENE 07 // FINAL BRAND EXPERIENCE */}
      <section
        data-floor="6"
        className="relative py-24 sm:py-32 px-4 sm:px-8 lg:px-14 max-w-[1400px] mx-auto"
      >
        <div className="tour-reveal rounded-3xl bg-[#191E25]/88 border border-white/[0.1] backdrop-blur-2xl p-8 sm:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/assets/icons/gymtrix-logo.png"
                alt="GYMTRIX"
                className="h-9 w-9 rounded object-cover"
              />
              <span className="hud-mono text-[11px] tracking-[0.22em] text-[#75B8CF]">
                07 // GYMTRIX PLATFORM
              </span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#F2F4F5]">
              Ready to run a tighter floor?
            </h2>
            <p className="mt-4 text-base text-[#9aa3ae]">
              Launch your isolated club workspace with 30-second Gate QR
              attendance, billing, trainer tools, and member portals.
            </p>
          </div>
          <div className="flex flex-wrap gap-3.5">
            <Link
              href="/register"
              className="btn-sweep inline-flex items-center gap-2.5 px-7 py-4 rounded-md bg-[#B9F43A] text-[#111419] font-semibold text-sm hover:bg-[#c8f75e] transition-colors"
            >
              <span>Open your gym account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-md border border-white/[0.16] text-[#F2F4F5] font-medium text-sm hover:bg-white/[0.06] transition-colors"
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
