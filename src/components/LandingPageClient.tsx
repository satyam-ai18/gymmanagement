"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { PublicHeader, PublicFooter } from "@/components/ui/PublicChrome";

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
    title: "Members forget to renew",
    detail: "You write dates in a notebook, and members leave without you noticing.",
  },
  {
    num: "02",
    title: "Money gets lost",
    detail: "Cash, UPI and card payments are in many places. Pending fees get forgotten.",
  },
  {
    num: "03",
    title: "Everything is scattered",
    detail: "Members, trainers and new enquiries live in chats and sheets.",
  },
];

const HOW_IT_WORKS_ITEMS = [
  {
    num: "01",
    title: "Open your account",
    detail: "Type your gym name, your name, email and a password. Done.",
  },
  {
    num: "02",
    title: "Tell us about your gym",
    detail: "Add your city, your first plan and a few choices. We guide you.",
  },
  {
    num: "03",
    title: "Start managing",
    detail: "Add members, take payments, mark attendance and see everything on one screen.",
  },
];

const FEATURE_ITEMS = [
  {
    num: "01",
    title: "Members and attendance",
    detail: "Keep every member’s details. Mark who came today.",
  },
  {
    num: "02",
    title: "Plans and payments",
    detail: "Make plans like monthly or yearly. Save cash, UPI and card payments.",
  },
  {
    num: "03",
    title: "Trainers and programs",
    detail: "Set trainer timings. Give members workout and diet plans.",
  },
  {
    num: "04",
    title: "Leaderboard and challenges",
    detail:
      "Members earn points for coming to the gym. Men and women have separate boards, so it feels fair.",
  },
  {
    num: "05",
    title: "Business and alerts",
    detail:
      "Track equipment, new enquiries and expenses. Get an alert when a plan is about to end.",
  },
];

const WHO_ITEMS = [
  { num: "01", title: "Owner", detail: "See your money and your members at a glance." },
  { num: "02", title: "Front desk", detail: "Check people in and take payments quickly." },
  { num: "03", title: "Trainers", detail: "See your clients and their plans in one place." },
  {
    num: "04",
    title: "Members",
    detail: "Get the right plan, timely reminders and a rank to chase.",
  },
];

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeFloor, setActiveFloor] = useState(0);
  void isAuthenticated;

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
      <PublicHeader />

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
            <div className="hud-mono">{"// Software to manage your gym"}</div>
            <h1 className="mt-[14px] mb-[20px] text-[clamp(40px,5.4vw,84px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Open an account. <em className="em-grad">Run your whole gym.</em>
            </h1>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Sign up, tell us about your gym, and start. You get members, payments, trainers,
              attendance and a leaderboard in one place.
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
              Safe and private · Works on your phone · Easy setup
            </div>
          </div>
        </section>

        {/* Floor 1: L04 // The problem (Right) */}
        <section data-floor="1" className={sectionBase}>
          <div className={`${blockBase} min-[801px]:ml-auto`}>
            <div className="hud-mono">L04 // The problem</div>
            <h2 className="mt-[14px] mb-[20px] text-[clamp(32px,4.2vw,64px)] leading-[1.02] tracking-[-0.03em] font-bold break-words">
              Notebooks and Excel <em className="em-grad">can’t run a gym.</em>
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
              3 easy steps. <em className="em-grad">Your gym is ready.</em>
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
              All you need <em className="em-grad">in one place.</em>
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
              Good for <em className="em-grad">everyone</em> in your gym.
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
              Open your <em className="em-grad">gym account.</em>
            </h2>
            <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-[28px] max-w-[520px]">
              Start today. Your gym’s data stays private, and only your team can see it.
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

      <PublicFooter />
    </div>
  );
}
