"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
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
    detail: "Searchable directory, freeze/unfreeze controls and front-desk check-ins.",
  },
  {
    num: "02",
    title: "Trainers & Coaching",
    detail: "Assign shifts, coaching capacity and active client allocations per gym.",
  },
  {
    num: "03",
    title: "Workouts & Nutrition",
    detail: "Custom training splits and macro-balanced diet plans.",
  },
  {
    num: "04",
    title: "Revenue, Plans & Receipts",
    detail: "Track paid and pending invoices, expiry alerts, expenses and analytics.",
  },
];

const SCALE_ITEMS = [
  { num: "01", title: "Multi-gym", detail: "Run several branches from one platform." },
  { num: "02", title: "Private workspaces", detail: "Every club’s data stays isolated." },
  { num: "03", title: "Real-time alerts", detail: "Expiries, dues and check-ins as they happen." },
];

const ONBOARDING_STEPS = [
  { num: "01", title: "Create your club", detail: "Name, branches and branding." },
  { num: "02", title: "Add plans & trainers", detail: "Set pricing, shifts and capacity." },
  { num: "03", title: "Invite members", detail: "Start check-ins and billing the same day." },
];

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeFloor, setActiveFloor] = useState(0);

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
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const sectionBase =
    "relative z-10 min-h-screen flex items-center pt-[96px] px-[20px] pb-[64px] min-[801px]:pt-[110px] min-[801px]:pr-[56px] min-[801px]:pb-[80px] min-[801px]:pl-[190px]";
  const mobileScrim =
    "w-full max-w-[600px] text-left max-[800px]:mt-[38vh] max-[800px]:p-[18px] max-[800px]:backdrop-blur-[7px] max-[800px]:bg-[color-mix(in_srgb,var(--bg)_66%,transparent)]";

  return (
    <div className="relative text-[var(--fg)]">
      {/* Top Fixed Header: single line, 28px side padding, Sign in + Workspace never clipped */}
      <header
        className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-[28px] py-[14px] whitespace-nowrap"
        style={{ background: "linear-gradient(var(--bg), transparent)" }}
      >
        <Link href="/" className="flex items-center gap-3 whitespace-nowrap font-bold tracking-[0.2em] text-xs uppercase text-[var(--fg)]">
          <span>GYMOS</span>
          <span className="hud-mono border border-[var(--line)] px-[9px] py-[5px] max-[800px]:hidden">
            Multi-gym SaaS
          </span>
        </Link>

        <nav className="flex items-center gap-[26px] whitespace-nowrap hud-mono" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => scrollToFloor(0)}
            className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors cursor-pointer max-[900px]:hidden"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => scrollToFloor(2)}
            className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors cursor-pointer max-[900px]:hidden"
          >
            Modules
          </button>
          <button
            type="button"
            onClick={() => scrollToFloor(4)}
            className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors cursor-pointer max-[900px]:hidden"
          >
            Onboarding
          </button>
          <Link
            href="/login"
            className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors"
          >
            Sign in
          </Link>
          <Link
            href={isAuthenticated ? "/dashboard" : "/register"}
            className="text-[var(--acc)] border border-[var(--acc)] px-[14px] py-[9px] hover:bg-[var(--acc)] hover:text-[var(--acc-fg)] transition-colors"
          >
            {isAuthenticated ? "Workspace" : "Workspace"}
          </Link>
        </nav>
      </header>

      {/* Left Floor Indicator: small dots, only active (or hovered) floor shows label */}
      <aside
        className="fixed left-[28px] top-1/2 -translate-y-1/2 z-20 flex flex-col gap-[16px] hud-mono max-[800px]:hidden"
        aria-label="Floor indicator"
      >
        {FLOORS.map((f, idx) => {
          const isActive = activeFloor === idx;
          return (
            <button
              key={f.code}
              type="button"
              onClick={() => scrollToFloor(idx)}
              className={`group flex items-center gap-[12px] text-left cursor-pointer transition-colors ${
                isActive ? "text-[var(--acc)]" : "text-[var(--mut)]"
              }`}
            >
              <i
                className={`block w-[6px] h-[6px] rounded-full shrink-0 transition-transform duration-300 ${
                  isActive ? "bg-[var(--acc)] scale-150" : "bg-[var(--line)]"
                }`}
              />
              <span
                className={`whitespace-nowrap transition-all duration-300 ${
                  isActive
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 -translate-x-[6px] group-hover:opacity-100 group-hover:translate-x-0"
                }`}
              >
                {f.code} {f.name}
              </span>
            </button>
          );
        })}
      </aside>

      {/* Single Bottom-Left Floor Counter */}
      <div
        className="fixed left-[28px] bottom-[18px] z-20 pointer-events-none hud-mono"
        aria-hidden="true"
      >
        0{activeFloor + 1}/06 // {FLOORS[activeFloor]?.name}
      </div>

      <main>
        {/* Floor 0: Text Left / 3D Barbell Right */}
        <section data-floor="0" className={sectionBase}>
          <div className={mobileScrim}>
            <div className="hud-mono">{"// Multi-tenant gym OS — any club, private workspace"}</div>
            <h1 className="mt-[14px] mb-[20px] text-[clamp(40px,5.4vw,84px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Train <em className="not-italic text-[var(--acc)]">inside</em> your own floor.
            </h1>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Built for every fitness club, PT studio and strength box. Launch your own isolated
              workspace for members, trainers, plans, attendance, billing and real-time alerts.
            </p>
            <div className="flex flex-wrap gap-[12px]">
              <MagneticButton href={isAuthenticated ? "/dashboard" : "/register"} variant="primary">
                {isAuthenticated ? "Open my dashboard" : "Launch your gym"}
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign in to existing club
              </MagneticButton>
            </div>
          </div>
        </section>

        {/* Floor 1: Text Right (left-aligned inside) / 3D Dumbbell Rack Left */}
        <section data-floor="1" className={sectionBase}>
          <div className={`${mobileScrim} min-[801px]:ml-auto`}>
            <div className="hud-mono">L04 // Manifesto</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              One platform. Every <em className="not-italic text-[var(--acc)]">floor</em> of your
              gym.
            </h2>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] max-w-[520px]">
              From the front desk to the trainer floor to billing, every club runs in its own
              private workspace, with its own members, staff and numbers.
            </p>
          </div>
        </section>

        {/* Floor 2: Text Left / 3D Kettlebells Right */}
        <section data-floor="2" className={sectionBase}>
          <div className={mobileScrim}>
            <div className="hud-mono">L02 // Core modules</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Built for <em className="not-italic text-[var(--acc)]">daily ops.</em>
            </h2>
            <div className="mt-2">
              {CORE_MODULES.map((m, idx) => (
                <div
                  key={m.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === CORE_MODULES.length - 1 ? "border-b" : ""
                  }`}
                >
                  <span className="hud-mono pt-1">{m.num}</span>
                  <span>
                    <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">{m.title}</h3>
                    <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{m.detail}</p>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Floor 3: Text Right (left-aligned inside) / 3D Plate Stack Left */}
        <section data-floor="3" className={sectionBase}>
          <div className={`${mobileScrim} min-[801px]:ml-auto`}>
            <div className="hud-mono">L01 // Scale</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              From one club to <em className="not-italic text-[var(--acc)]">many.</em>
            </h2>
            <div className="mt-2">
              {SCALE_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === SCALE_ITEMS.length - 1 ? "border-b" : ""
                  }`}
                >
                  <span className="hud-mono pt-1">{item.num}</span>
                  <span>
                    <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{item.detail}</p>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Floor 4: Text Left / 3D Bench Right */}
        <section data-floor="4" className={sectionBase}>
          <div className={mobileScrim}>
            <div className="hud-mono">GR // Onboarding</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Live in <em className="not-italic text-[var(--acc)]">three steps.</em>
            </h2>
            <div className="mt-2">
              {ONBOARDING_STEPS.map((step, idx) => (
                <div
                  key={step.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === ONBOARDING_STEPS.length - 1 ? "border-b" : ""
                  }`}
                >
                  <span className="hud-mono pt-1">{step.num}</span>
                  <span>
                    <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">
                      {step.title}
                    </h3>
                    <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{step.detail}</p>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Floor 5: Text Right (left-aligned inside) / 3D Accent Barbell Left */}
        <section data-floor="5" className={sectionBase}>
          <div className={`${mobileScrim} min-[801px]:ml-auto`}>
            <div className="hud-mono">FL // Launch</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Open your <em className="not-italic text-[var(--acc)]">floor.</em>
            </h2>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Start your private workspace, or sign in to the club you already run.
            </p>
            <div className="flex flex-wrap gap-[12px]">
              <MagneticButton href={isAuthenticated ? "/dashboard" : "/register"} variant="primary">
                {isAuthenticated ? "Open my dashboard" : "Create gym workspace"}
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign in
              </MagneticButton>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Hairline Footer */}
      <footer className="relative z-10 border-t border-[var(--line)] px-[20px] min-[801px]:pl-[190px] min-[801px]:pr-[56px] py-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
          <div className="space-y-2">
            <div className="font-bold tracking-[0.2em] uppercase">GYMOS</div>
            <p className="text-[var(--mut)] leading-relaxed max-w-xs">
              Multi-tenant gym management for independent fitness clubs, studios, and strength boxes.
            </p>
          </div>

          <div className="space-y-2">
            <div className="hud-mono text-[var(--fg)]">Platform</div>
            <ul className="space-y-1.5 text-[var(--mut)]">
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
            <div className="hud-mono text-[var(--fg)]">Access</div>
            <ul className="space-y-1.5 text-[var(--mut)]">
              <li>
                <Link href="/register" className="hover:text-[var(--acc)]">
                  Create Gym Workspace
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[var(--acc)]">
                  Sign in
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
        </div>
      </footer>
    </div>
  );
}
