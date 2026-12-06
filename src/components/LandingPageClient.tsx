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

const MANIFESTO_ITEMS = [
  {
    num: "01",
    title: "Your gym, your tenant",
    detail: "Every club gets its own isolated workspace and settings.",
  },
  {
    num: "02",
    title: "Built for the whole team",
    detail: "Admin, staff and trainer roles see only what they need.",
  },
  {
    num: "03",
    title: "Always in sync",
    detail: "Expiries, dues and check-ins surface as alerts, in-app and on your phone.",
  },
];

const MODULE_ITEMS = [
  {
    num: "01",
    title: "Core Operations",
    detail: "Overview, members, plans, attendance and payments.",
  },
  {
    num: "02",
    title: "Coaching & Programming",
    detail: "Trainers, workout plans and diet plans, assigned per member.",
  },
  {
    num: "03",
    title: "Business & Inventory",
    detail: "Equipment, enquiries, expenses and reports.",
  },
  {
    num: "04",
    title: "Alerts & Web Push",
    detail: "In-app notifications and PWA push for expiries and dues.",
  },
];

const SCALE_ITEMS = [
  {
    num: "01",
    title: "Tenant isolation",
    detail: "Every table is scoped by gym_id and enforced with composite foreign keys.",
  },
  {
    num: "02",
    title: "Role-based access",
    detail: "Admin, staff and trainer permissions on every API route.",
  },
  {
    num: "03",
    title: "Secure sessions",
    detail: "HttpOnly JWT cookie, checked against an active gym on each request.",
  },
];

const ONBOARDING_ITEMS = [
  {
    num: "01",
    title: "Register your club",
    detail: "Gym name, owner name, email and password.",
  },
  {
    num: "02",
    title: "Workspace is created",
    detail: "A new tenant, default settings and your admin account.",
  },
  {
    num: "03",
    title: "Open the dashboard",
    detail: "Enroll members, add plans and start check-ins.",
  },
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
  const blockBase =
    "w-full max-w-[600px] text-left max-[800px]:mt-[38vh] max-[800px]:p-[18px] max-[800px]:backdrop-blur-[7px] max-[800px]:bg-[color-mix(in_srgb,var(--bg)_66%,transparent)]";

  return (
    <div className="relative text-[var(--fg)]">
      {/* Top Fixed Header */}
      <header
        className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-[28px] py-[14px] whitespace-nowrap"
        style={{ background: "linear-gradient(var(--bg), transparent)" }}
      >
        <Link
          href="/"
          className="flex items-center gap-3 whitespace-nowrap font-bold tracking-[0.2em] text-xs uppercase text-[var(--fg)]"
        >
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
          <Link href="/login" className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors">
            Sign in
          </Link>
          <Link
            href={isAuthenticated ? "/dashboard" : "/register"}
            className="text-[var(--acc)] border border-[var(--acc)] px-[14px] py-[9px] hover:bg-[var(--acc)] hover:text-[var(--acc-fg)] transition-colors"
          >
            {isAuthenticated ? "Workspace" : "Launch workspace"}
          </Link>
        </nav>
      </header>

      {/* Left Floor Indicator */}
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

      {/* Bottom-Left Floor Counter */}
      <div
        className="fixed left-[28px] bottom-[18px] z-20 pointer-events-none hud-mono"
        aria-hidden="true"
      >
        0{activeFloor + 1}/06 // {FLOORS[activeFloor]?.name}
      </div>

      <main>
        {/* Floor 0: RF // Home */}
        <section data-floor="0" className={sectionBase}>
          <div className={blockBase}>
            <div className="hud-mono">{"// Multi-tenant gym OS — any club, private workspace"}</div>
            <h1 className="mt-[14px] mb-[20px] text-[clamp(40px,5.4vw,84px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Train <em className="not-italic text-[var(--acc)]">inside</em> your own floor.
            </h1>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Launch an isolated workspace for your club: members, trainers, plans, attendance,
              billing and real-time alerts, all under one login.
            </p>
            <div className="flex flex-wrap gap-[12px]">
              <MagneticButton href="/register" variant="primary">
                Launch new gym workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign in to existing club
              </MagneticButton>
            </div>
          </div>
        </section>

        {/* Floor 1: L04 // Manifesto (Right) */}
        <section data-floor="1" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">L04 // Manifesto</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              One platform. Every <em className="not-italic text-[var(--acc)]">floor</em> of your
              gym.
            </h2>
            <div className="mt-2">
              {MANIFESTO_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === MANIFESTO_ITEMS.length - 1 ? "border-b" : ""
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

        {/* Floor 2: L02 // Modules (Left) */}
        <section data-floor="2" className={sectionBase}>
          <div className={blockBase}>
            <div className="hud-mono">L02 // Core modules</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Built for <em className="not-italic text-[var(--acc)]">daily ops.</em>
            </h2>
            <div className="mt-2">
              {MODULE_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === MODULE_ITEMS.length - 1 ? "border-b" : ""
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

        {/* Floor 3: L01 // Scale (Right) */}
        <section data-floor="3" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">L01 // Scale</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Isolated by <em className="not-italic text-[var(--acc)]">design.</em>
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

        {/* Floor 4: GR // Onboarding (Left) */}
        <section data-floor="4" className={sectionBase}>
          <div className={blockBase}>
            <div className="hud-mono">GR // Onboarding</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Live in <em className="not-italic text-[var(--acc)]">three steps.</em>
            </h2>
            <div className="mt-2">
              {ONBOARDING_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === ONBOARDING_ITEMS.length - 1 ? "border-b" : ""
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

        {/* Floor 5: FL // Launch (Right) */}
        <section data-floor="5" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">FL // Launch</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Open your <em className="not-italic text-[var(--acc)]">floor.</em>
            </h2>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Start a private workspace for your club, or sign in to the one you already run.
            </p>
            <div className="flex flex-wrap gap-[12px]">
              <MagneticButton href="/register" variant="primary">
                Launch new gym workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign in to existing club
              </MagneticButton>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
