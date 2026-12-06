"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";

const FLOORS = [
  { code: "RF", name: "Home" },
  { code: "L04", name: "Problem" },
  { code: "L02", name: "How it works" },
  { code: "L01", name: "Features" },
  { code: "GR", name: "Who it’s for" },
  { code: "FL", name: "Launch" },
];

const PROBLEM_ITEMS = [
  {
    num: "01",
    title: "Lost renewals",
    detail: "Expiry dates live in a notebook, so members quietly drop off.",
  },
  {
    num: "02",
    title: "Money you can’t see",
    detail: "Cash, UPI and cards sit in different places. Pending dues get forgotten.",
  },
  {
    num: "03",
    title: "Scattered people",
    detail: "Members, trainers and leads are spread across chats and sheets.",
  },
];

const HOW_IT_WORKS_ITEMS = [
  {
    num: "01",
    title: "Open your account",
    detail: "Club name, owner, email and password. Your private workspace is created instantly.",
  },
  {
    num: "02",
    title: "Fill in your gym",
    detail: "City, branches, your first plan and leaderboard choices, in a short guided setup.",
  },
  {
    num: "03",
    title: "Start managing",
    detail: "Enroll members, take payments, log check-ins and track everything from one dashboard.",
  },
];

const FEATURE_ITEMS = [
  {
    num: "01",
    title: "Members & Attendance",
    detail: "Directory, enrolment, freeze and unfreeze, front-desk check-ins.",
  },
  {
    num: "02",
    title: "Plans & Payments",
    detail: "Membership tiers, cash, card, UPI and bank payments, with invoice codes.",
  },
  {
    num: "03",
    title: "Trainers & Programs",
    detail: "Shifts, client allocation, workout plans and diet plans.",
  },
  {
    num: "04",
    title: "Leaderboard & Challenges",
    detail: "Separate Men and Women boards, streaks and badges that bring members back.",
  },
  {
    num: "05",
    title: "Business & Alerts",
    detail: "Equipment, enquiries, expenses, reports and renewal alerts on your phone.",
  },
];

const WHO_ITEMS = [
  { num: "01", title: "Owners", detail: "Revenue, dues and growth in one view." },
  { num: "02", title: "Front desk", detail: "Fast check-ins, enrolments and payments." },
  { num: "03", title: "Trainers", detail: "Their clients, workouts and diets in one place." },
  {
    num: "04",
    title: "Members",
    detail: "The right plan, on-time reminders and a rank to chase.",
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
            How it works
          </button>
          <button
            type="button"
            onClick={() => scrollToFloor(3)}
            className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors cursor-pointer max-[900px]:hidden"
          >
            Features
          </button>
          <Link href="/login" className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors">
            Sign in
          </Link>
          <Link
            href={isAuthenticated ? "/dashboard" : "/register"}
            className="text-[var(--acc)] border border-[var(--acc)] px-[14px] py-[9px] hover:bg-[var(--acc)] hover:text-[var(--acc-fg)] transition-colors"
          >
            {isAuthenticated ? "Workspace" : "Open account"}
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
            <div className="hud-mono">{"// GYMOS — management software for every gym"}</div>
            <h1 className="mt-[14px] mb-[20px] text-[clamp(40px,5.4vw,84px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Open an account. <em className="not-italic text-[var(--acc)]">Run your whole gym.</em>
            </h1>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Sign up, fill in your gym’s details, and GYMOS gives you members, billing, trainers,
              attendance and a leaderboard, ready to use.
            </p>
            <div className="flex flex-wrap gap-[12px]">
              <MagneticButton href="/register" variant="primary">
                Open your gym account
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline">
                Sign in to existing club
              </MagneticButton>
            </div>
            <div className="hud-mono mt-[24px]">
              Private workspace per club · Works on your phone · Guided setup
            </div>
          </div>
        </section>

        {/* Floor 1: L04 // The problem (Right) */}
        <section data-floor="1" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">L04 // The problem</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Registers, Excel and WhatsApp{" "}
              <em className="not-italic text-[var(--acc)]">can’t run a gym.</em>
            </h2>
            <div className="mt-2">
              {PROBLEM_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === PROBLEM_ITEMS.length - 1 ? "border-b" : ""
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

        {/* Floor 2: L02 // How it works (Left) */}
        <section data-floor="2" className={sectionBase}>
          <div className={blockBase}>
            <div className="hud-mono">L02 // How it works</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Three steps. <em className="not-italic text-[var(--acc)]">Your gym is live.</em>
            </h2>
            <div className="mt-2">
              {HOW_IT_WORKS_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === HOW_IT_WORKS_ITEMS.length - 1 ? "border-b" : ""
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

        {/* Floor 3: L01 // What you get (Right) */}
        <section data-floor="3" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">L01 // What you get</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Everything a gym <em className="not-italic text-[var(--acc)]">needs.</em>
            </h2>
            <div className="mt-2">
              {FEATURE_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === FEATURE_ITEMS.length - 1 ? "border-b" : ""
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

        {/* Floor 4: GR // Built for the whole gym (Left) */}
        <section data-floor="4" className={sectionBase}>
          <div className={blockBase}>
            <div className="hud-mono">GR // Built for the whole gym</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Useful for <em className="not-italic text-[var(--acc)]">everyone</em> inside.
            </h2>
            <div className="mt-2">
              {WHO_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)] ${
                    idx === WHO_ITEMS.length - 1 ? "border-b" : ""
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
              Create your gym’s account and start managing today. Every club’s data stays private in
              its own workspace.
            </p>
            <div className="flex flex-wrap gap-[12px]">
              <MagneticButton href="/register" variant="primary">
                Open your gym account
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
