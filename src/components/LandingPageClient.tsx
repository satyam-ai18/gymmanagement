"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";

const CONTACT_CONFIG = {
  email: "hello@gymos.in",
  phone: "+91 00000 00000",
  phoneHref: "tel:+910000000000",
  whatsappUrl: "https://wa.me/910000000000",
  instagramLabel: "Instagram @gymos",
  instagramUrl: "https://instagram.com/gymos",
  address: "Your city, India",
};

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
    detail: "Dates are in a notebook, so members leave without you knowing.",
  },
  {
    num: "02",
    title: "Money you can’t see",
    detail: "Cash, UPI and card money is in many places. Unpaid fees get forgotten.",
  },
  {
    num: "03",
    title: "Scattered people",
    detail: "Members and trainers are in chats and sheets. Nothing is in one place.",
  },
];

const HOW_IT_WORKS_ITEMS = [
  {
    num: "01",
    title: "Open your account",
    detail:
      "Add your gym name, your name, email and a password. Your gym space is ready at once.",
  },
  {
    num: "02",
    title: "Fill in your gym",
    detail: "Add your city, your first plan and your leaderboard choice. It takes a few minutes.",
  },
  {
    num: "03",
    title: "Start managing",
    detail: "Add members, take payments and mark attendance. See everything in one place.",
  },
];

const FEATURE_ITEMS = [
  {
    num: "01",
    title: "Members & Attendance",
    detail: "Member list, joining, pause a member, and daily check-in.",
  },
  {
    num: "02",
    title: "Plans & Payments",
    detail: "Make plans. Take cash, card or UPI payments. Every payment gets a receipt number.",
  },
  {
    num: "03",
    title: "Trainers & Programs",
    detail: "Trainer timings, their clients, workout plans and diet plans.",
  },
  {
    num: "04",
    title: "Leaderboard & Challenges",
    detail: "Separate Men and Women boards. Points and badges make members come back.",
  },
  {
    num: "05",
    title: "Business & Alerts",
    detail: "Equipment, new enquiries, expenses, reports and renewal alerts on your phone.",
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
            <div className="hud-mono">{"// GYMOS — easy software to run any gym"}</div>
            <h1 className="mt-[14px] mb-[20px] text-[clamp(40px,5.4vw,84px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Open an account. <em className="not-italic text-[var(--acc)]">Run your whole gym.</em>
            </h1>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Make your account, add your gym’s details, and start. Members, payments, trainers,
              attendance and a leaderboard are all ready.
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
              Your data stays private · Works on your phone · Easy setup
            </div>
          </div>
        </section>

        {/* Floor 1: L04 // The problem (Right) */}
        <section data-floor="1" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">L04 // The problem</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Notebooks and Excel <em className="not-italic text-[var(--acc)]">can’t run a gym.</em>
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
              Make your gym’s account and start today. Your data stays private and safe.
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

      {/* Reference v6 Footer */}
      <footer
        id="ft"
        className="relative z-10 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_78%,transparent)] backdrop-blur-[14px] px-[20px] py-[40px] pb-[28px] min-[801px]:pt-[56px] min-[801px]:pr-[56px] min-[801px]:pb-[32px] min-[801px]:pl-[190px]"
      >
        <div className="grid grid-cols-1 min-[801px]:grid-cols-[1.4fr_1fr_1.2fr] gap-[28px] min-[801px]:gap-[40px] max-w-[1000px]">
          <div>
            <div className="font-bold tracking-[0.2em] text-xs uppercase text-[var(--fg)]">
              GYMOS
            </div>
            <p className="mt-3 text-[var(--mut)] text-sm leading-[1.6] max-w-[320px]">
              Easy software to run any gym. Members, payments, trainers, attendance and a
              leaderboard in one place.
            </p>
          </div>

          <div>
            <h4 className="hud-mono mb-[14px]">Quick links</h4>
            <button
              type="button"
              onClick={() => scrollToFloor(3)}
              className="block text-left text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToFloor(2)}
              className="block text-left text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm cursor-pointer"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => scrollToFloor(4)}
              className="block text-left text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm cursor-pointer"
            >
              Who it’s for
            </button>
            <Link
              href="/register"
              className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
            >
              Open your gym account
            </Link>
            <Link
              href="/login"
              className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
            >
              Sign in
            </Link>
          </div>

          <div>
            <h4 className="hud-mono mb-[14px]">Contact us</h4>
            <a
              href={`mailto:${CONTACT_CONFIG.email}`}
              className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
            >
              {CONTACT_CONFIG.email}
            </a>
            <a
              href={CONTACT_CONFIG.phoneHref}
              className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
            >
              {CONTACT_CONFIG.phone}
            </a>
            <a
              href={CONTACT_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
            >
              WhatsApp us
            </a>
            <a
              href={CONTACT_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
            >
              {CONTACT_CONFIG.instagramLabel}
            </a>
            <p className="mt-2 text-[var(--mut)] text-sm">{CONTACT_CONFIG.address}</p>
          </div>
        </div>

        <div className="mt-[40px] pt-[18px] border-t border-[var(--line)] flex justify-between gap-3 flex-wrap max-w-[1000px] hud-mono">
          <span>© 2026 GYMOS. All rights reserved.</span>
          <span>Privacy · Terms</span>
        </div>
      </footer>
    </div>
  );
}
