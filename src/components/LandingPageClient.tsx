"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Building2, Database, Lock, ShieldCheck, Users, Bell } from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";

const FLOORS = [
  { code: "RF", name: "Home" },
  { code: "L04", name: "Manifesto" },
  { code: "L02", name: "Modules" },
  { code: "L01", name: "Scale" },
  { code: "GR", name: "Onboarding" },
  { code: "FL", name: "Launch" },
];

const CORE_MODULES = [
  {
    num: "01",
    title: "Member CRM & Attendance",
    detail: "Searchable directory, freeze/unfreeze controls, and front-desk check-ins.",
    image: "/assets/images/gym-interior.webp",
  },
  {
    num: "02",
    title: "Trainers & Coaching",
    detail: "Assign shifts, coaching capacity, and active client allocations per gym.",
    image: "/assets/images/trainer-coaching.webp",
  },
  {
    num: "03",
    title: "Workouts & Nutrition",
    detail: "Custom training splits and macro-balanced diet plans in PostgreSQL.",
    image: "/assets/images/healthy-nutrition.webp",
  },
  {
    num: "04",
    title: "Revenue, Plans & Receipts",
    detail: "Track paid/pending invoices, expiry alerts, expenses, and analytics.",
    image: "/assets/images/dumbbell-rack.webp",
  },
];

const CLUB_TYPES = [
  { title: "Independent Gyms", desc: "Walk-ins, monthly/annual plans, renewals & front-desk billing." },
  { title: "PT Studios", desc: "Coach assignments, custom splits, nutrition logs & attendance." },
  { title: "Strength & CrossFit", desc: "Equipment inventory, maintenance schedules & daily check-ins." },
  { title: "Multi-Branch Clubs", desc: "Strict per-gym tenant isolation with zero cross-club leakage." },
];

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeFloor, setActiveFloor] = useState(0);
  const [altMeters, setAltMeters] = useState(25);
  const [countersStarted, setCountersStarted] = useState(false);
  const [counts, setCounts] = useState({ modules: 0, isolation: 0, roles: 0, alerts: 0 });
  const scaleRef = useRef<HTMLElement | null>(null);

  const scrollToFloor = (idx: number) => {
    const secs = document.querySelectorAll<HTMLElement>("section[data-floor]");
    const target = secs[idx];
    if (!target) return;
    const top = target.offsetTop + target.offsetHeight / 2 - window.innerHeight / 2;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  useEffect(() => {
    const onScroll = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>("section[data-floor]"));
      if (secs.length === 0) return;
      const mid = window.scrollY + window.innerHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      secs.forEach((s, i) => {
        const c = s.offsetTop + s.offsetHeight / 2;
        const d = Math.abs(mid - c);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setActiveFloor(best);
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxS));
      setAltMeters(Math.max(0, 25 - progress * 25));
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = scaleRef.current;
    if (!el || countersStarted) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setCountersStarted(true);
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / 900);
          setCounts({
            modules: Math.round(12 * t),
            isolation: Math.round(100 * t),
            roles: Math.max(1, Math.round(3 * t)),
            alerts: Math.round(24 * t),
          });
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [countersStarted]);

  return (
    <div className="relative text-[var(--fg)]">
      {/* Top Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 backdrop-blur-md bg-[color-mix(in_srgb,var(--bg)_65%,transparent)] border-b border-[var(--line)]">
        <Link href="/" className="flex items-center gap-2.5">
          <img src="/assets/icons/gymos-mark.svg" alt="GymOS" className="w-6 h-6" />
          <span className="font-bold tracking-[0.2em] text-sm uppercase">GYMOS</span>
          <span className="hud-mono hidden sm:inline border border-[var(--line)] px-2 py-0.5 text-[var(--acc)]">
            Multi-Gym SaaS
          </span>
        </Link>

        <nav className="flex items-center gap-5 hud-mono" aria-label="Floor navigation">
          <button
            type="button"
            onClick={() => scrollToFloor(0)}
            className="hidden md:inline hover:text-[var(--acc)] cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => scrollToFloor(2)}
            className="hidden md:inline hover:text-[var(--acc)] cursor-pointer"
          >
            Modules
          </button>
          <button
            type="button"
            onClick={() => scrollToFloor(4)}
            className="hidden md:inline hover:text-[var(--acc)] cursor-pointer"
          >
            Onboarding
          </button>
          <Link
            href="/login"
            className="hidden sm:inline text-[var(--fg)] hover:text-[var(--acc)] transition-colors"
          >
            Sign In
          </Link>
          <Link
            href={isAuthenticated ? "/dashboard" : "/register"}
            className="text-[var(--acc)] border border-[var(--acc)] px-3 py-1.5 hover:bg-[var(--acc)] hover:text-[var(--acc-fg)] transition-colors"
          >
            {isAuthenticated ? "Workspace" : "Launch Gym"}
          </Link>
        </nav>
      </header>

      {/* Left Floor-Elevator Navigation (Desktop) */}
      <aside
        className="fixed left-6 top-1/2 -translate-y-1/2 z-20 hidden lg:flex flex-col gap-3.5 hud-mono"
        aria-label="Elevator floor selector"
      >
        {FLOORS.map((f, idx) => (
          <button
            key={f.code}
            type="button"
            onClick={() => scrollToFloor(idx)}
            className={`text-left transition-all cursor-pointer ${
              activeFloor === idx
                ? "opacity-100 text-[var(--acc)] translate-x-1"
                : "opacity-45 hover:opacity-80 text-[var(--fg)]"
            }`}
          >
            {f.code} {f.name}
          </button>
        ))}
      </aside>

      {/* Bottom HUD Bar */}
      <div
        className="fixed left-6 right-6 bottom-4 z-20 flex items-center justify-between pointer-events-none hud-mono"
        aria-hidden="true"
      >
        <span>
          0{activeFloor + 1}/06 // {FLOORS[activeFloor]?.name}
        </span>
        <span>ALT +{altMeters.toFixed(1)} M</span>
      </div>

      {/* Scroll-Driven 6-Floor Experience */}
      <main>
        {/* Floor 0: RF // Home */}
        <section
          data-floor="0"
          className="relative min-h-screen flex flex-col justify-center px-6 md:px-16 lg:pl-32 py-28"
        >
          <div className="max-w-xl glass-card p-6 sm:p-8 lg:bg-transparent lg:border-0 lg:backdrop-blur-none lg:p-0">
            <div className="hud-mono text-[var(--acc)]">
              {"// MULTI-TENANT GYM OS — ANY CLUB, PRIVATE WORKSPACE"}
            </div>
            <h1 className="mt-3 text-[clamp(44px,8.2vw,110px)] font-bold leading-[0.94] tracking-[-0.03em]">
              Train <em className="not-italic text-[var(--acc)]">inside</em> your own floor.
            </h1>
            <p className="mt-5 text-[clamp(15px,1.5vw,19px)] leading-relaxed text-[var(--mut)] max-w-lg">
              Built for every fitness club, PT studio, and strength box — launch your own isolated
              workspace for members, trainers, plans, attendance, billing, and real-time alerts.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton href={isAuthenticated ? "/dashboard" : "/register"} variant="primary">
                {isAuthenticated ? "Open My Dashboard" : "Launch Your Gym Workspace"}
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign In to Existing Club
              </MagneticButton>
            </div>
          </div>
        </section>

        {/* Floor 1: L04 // Manifesto */}
        <section
          data-floor="1"
          className="relative min-h-screen flex flex-col justify-center items-center text-center px-6 md:px-16 py-28"
        >
          <div className="max-w-4xl w-full">
            <div className="hud-mono text-[var(--acc)]">L04 // MULTI-GYM ARCHITECTURE</div>
            <h2 className="mt-3 text-[clamp(36px,6vw,84px)] font-bold leading-[0.95] tracking-[-0.03em]">
              Not one gym. <em className="not-italic text-[var(--acc)]">Every gym.</em>
              <br />
              Isolated to the <em className="not-italic text-[var(--acc)]">core.</em>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[var(--mut)] max-w-xl mx-auto">
              Every club runs inside its own strict tenant boundary with composite foreign keys,
              RBAC roles, and zero cross-gym data leakage.
            </p>
            <div className="mt-10 overflow-hidden border-y border-[var(--line)] py-3 hud-mono">
              <span className="marquee-track text-[var(--fg)]">
                MEMBERS // ATTENDANCE // TRAINERS // WORKOUTS // DIETS // PAYMENTS // WEB PUSH //
                PER-GYM ISOLATION // MEMBERS // ATTENDANCE // TRAINERS // WORKOUTS // DIETS //
                PAYMENTS // WEB PUSH // PER-GYM ISOLATION //&nbsp;
              </span>
            </div>
          </div>
        </section>

        {/* Floor 2: L02 // Modules */}
        <section
          data-floor="2"
          className="relative min-h-screen flex flex-col justify-center px-6 md:px-16 lg:pl-32 py-28"
        >
          <div className="max-w-xl ml-auto text-left lg:text-right glass-card p-6 sm:p-8 lg:bg-transparent lg:border-0 lg:backdrop-blur-none lg:p-0">
            <div className="hud-mono text-[var(--acc)]">L02 // CORE MODULES</div>
            <h2 className="mt-3 text-[clamp(36px,6vw,80px)] font-bold leading-[0.95] tracking-[-0.03em]">
              Built for <em className="not-italic text-[var(--acc)]">daily ops.</em>
            </h2>
            <ul className="mt-6 border-b border-[var(--line)]">
              {CORE_MODULES.map((m) => (
                <li
                  key={m.num}
                  className="border-t border-[var(--line)] py-4 flex flex-col lg:items-end gap-1"
                >
                  <div className="flex items-center gap-3 text-xl sm:text-2xl font-semibold">
                    <span className="hud-mono text-[var(--acc)]">{m.num}</span>
                    <span>{m.title}</span>
                  </div>
                  <p className="text-xs text-[var(--mut)] max-w-md">{m.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Floor 3: L01 // Scale & Club Types */}
        <section
          ref={scaleRef}
          data-floor="3"
          className="relative min-h-screen flex flex-col justify-center px-6 md:px-16 lg:pl-32 py-28"
        >
          <div className="max-w-2xl glass-card p-6 sm:p-8">
            <div className="hud-mono text-[var(--acc)]">L01 // PLATFORM METRICS &amp; CLUBS</div>
            <h2 className="mt-3 text-[clamp(34px,5.2vw,68px)] font-bold leading-[0.96] tracking-[-0.03em]">
              Clubs that <em className="not-italic text-[var(--acc)]">scale.</em>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-6 pb-6 border-b border-[var(--line)]">
              <div>
                <b className="block text-3xl sm:text-4xl font-bold text-[var(--acc)] tabular-nums">
                  {counts.modules}+
                </b>
                <span className="hud-mono">Modules</span>
              </div>
              <div>
                <b className="block text-3xl sm:text-4xl font-bold text-[var(--acc)] tabular-nums">
                  {counts.isolation}%
                </b>
                <span className="hud-mono">Tenant Lock</span>
              </div>
              <div>
                <b className="block text-3xl sm:text-4xl font-bold text-[var(--acc)] tabular-nums">
                  {counts.roles}
                </b>
                <span className="hud-mono">RBAC Roles</span>
              </div>
              <div>
                <b className="block text-3xl sm:text-4xl font-bold text-[var(--acc)] tabular-nums">
                  {counts.alerts}/7
                </b>
                <span className="hud-mono">Push Alerts</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              {CLUB_TYPES.map((club) => (
                <div key={club.title} className="border border-[var(--line)] p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Building2 className="w-4 h-4 text-[var(--acc)]" />
                    <span>{club.title}</span>
                  </div>
                  <p className="text-xs text-[var(--mut)] mt-1.5 leading-relaxed">{club.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Floor 4: GR // Onboarding */}
        <section
          data-floor="4"
          className="relative min-h-screen flex flex-col justify-center items-center text-center px-6 md:px-16 py-28"
        >
          <div className="max-w-5xl w-full">
            <div className="hud-mono text-[var(--acc)]">GR // QUICK ONBOARDING</div>
            <h2 className="mt-3 text-[clamp(36px,6vw,78px)] font-bold leading-[0.95] tracking-[-0.03em]">
              Launch in <em className="not-italic text-[var(--acc)]">three steps.</em>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10 text-left">
              <div className="glass-card p-6 space-y-3">
                <span className="hud-mono text-[var(--acc)]">Step 01 // Provision</span>
                <h3 className="text-xl font-bold">Create Gym Workspace</h3>
                <p className="text-xs text-[var(--mut)] leading-relaxed">
                  Register with your club name. GymOS creates an isolated gym tenant and admin
                  account immediately.
                </p>
              </div>
              <div className="glass-card-hot p-6 space-y-3">
                <span className="hud-mono text-[var(--acc)]">Step 02 // Configure</span>
                <h3 className="text-xl font-bold">Set Plans &amp; Trainers</h3>
                <p className="text-xs text-[var(--mut)] leading-relaxed">
                  Define membership tiers, trainer shifts, workout splits, diet templates, and
                  equipment inventory.
                </p>
              </div>
              <div className="glass-card p-6 space-y-3">
                <span className="hud-mono text-[var(--acc)]">Step 03 // Operate</span>
                <h3 className="text-xl font-bold">Track Members &amp; Alerts</h3>
                <p className="text-xs text-[var(--mut)] leading-relaxed">
                  Log attendance, collect payments, inspect revenue analytics, and trigger Web Push
                  reminders.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Floor 5: FL // Launch & Proper Bottom Footer */}
        <section
          data-floor="5"
          className="relative min-h-screen flex flex-col justify-between px-6 md:px-16 pt-28 pb-16"
        >
          <div className="max-w-3xl mx-auto text-center my-auto glass-card p-8 sm:p-12">
            <div className="hud-mono text-[var(--acc)]">FL // GROUND FLOOR</div>
            <h2 className="mt-3 text-[clamp(36px,6vw,80px)] font-bold leading-[0.95] tracking-[-0.03em]">
              Step on <em className="not-italic text-[var(--acc)]">your floor.</em>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[var(--mut)] max-w-xl mx-auto">
              Launch an isolated workspace for your gym in under a minute, or sign in to your
              existing club dashboard.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <MagneticButton href={isAuthenticated ? "/dashboard" : "/register"} variant="primary">
                {isAuthenticated ? "Open Dashboard" : "Create Gym Workspace"}
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign In
              </MagneticButton>
            </div>
          </div>

          {/* Multi-Column Bottom Footer */}
          <footer className="max-w-7xl w-full mx-auto mt-16 glass-card p-6 sm:p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <img src="/assets/icons/gymos-mark.svg" alt="GymOS" className="w-5 h-5" />
                  <span className="font-bold tracking-[0.18em] text-sm">GYMOS</span>
                </div>
                <p className="text-xs text-[var(--mut)] leading-relaxed">
                  Multi-tenant gym operating system for independent gyms, studios, and fitness
                  clubs.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="hud-mono text-[var(--fg)]">Platform</h3>
                <ul className="space-y-1.5 text-xs text-[var(--mut)]">
                  <li>
                    <Link href="/dashboard/members" className="hover:text-[var(--acc)]">
                      Members &amp; Check-ins
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard/plans" className="hover:text-[var(--acc)]">
                      Plans &amp; Billing
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard/trainers" className="hover:text-[var(--acc)]">
                      Trainers &amp; Workouts
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard/reports" className="hover:text-[var(--acc)]">
                      Revenue Analytics
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="hud-mono text-[var(--fg)]">Workspace</h3>
                <ul className="space-y-1.5 text-xs text-[var(--mut)]">
                  <li>
                    <Link href="/register" className="hover:text-[var(--acc)]">
                      Launch New Gym
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-[var(--acc)]">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard" className="hover:text-[var(--acc)]">
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard/notifications" className="hover:text-[var(--acc)]">
                      Web Push Alerts
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="hud-mono text-[var(--fg)]">Security</h3>
                <ul className="space-y-1.5 text-xs text-[var(--mut)]">
                  <li className="flex items-center gap-2">
                    <Database className="w-3.5 h-3.5 text-[var(--acc)]" /> PostgreSQL Composite FKs
                  </li>
                  <li className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-[var(--acc)]" /> Per-Gym Tenant Isolation
                  </li>
                  <li className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-[var(--acc)]" /> Admin · Staff · Trainer RBAC
                  </li>
                  <li className="flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-[var(--acc)]" /> VAPID Web Push
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row items-center justify-between gap-2 hud-mono">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--acc)]" /> © GymOS Multi-Tenant
                Platform
              </span>
              <span>Assets licensed under CC0 &amp; Pexels (ASSET_LICENSES.md)</span>
            </div>
          </footer>
        </section>
      </main>
    </div>
  );
}
