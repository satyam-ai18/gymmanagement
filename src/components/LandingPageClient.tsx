"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  BarChart3,
  Bell,
  CalendarCheck,
  CreditCard,
  QrCode,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { PublicHeader, PublicFooter } from "@/components/ui/PublicChrome";

const FLOORS = [
  { code: "01", name: "Hero" },
  { code: "02", name: "Features" },
  { code: "03", name: "How it works" },
  { code: "04", name: "Preview" },
  { code: "05", name: "Benefits" },
  { code: "06", name: "FAQ" },
  { code: "07", name: "Launch" },
];

const FEATURE_CARDS = [
  {
    icon: Users,
    tag: "Members",
    title: "Member profiles & logins",
    detail: "Enroll members in seconds with automatic portal credentials and expiry tracking.",
  },
  {
    icon: QrCode,
    tag: "Gate QR",
    title: "30-second rotating entry QR",
    detail: "Signed ENTRY and EXIT QR codes with 100m geofence checks and daily visit caps.",
  },
  {
    icon: CreditCard,
    tag: "Billing",
    title: "Plans, UPI & cash receipts",
    detail: "Create monthly or annual plans and record cash, card, UPI or bank transfers.",
  },
  {
    icon: CalendarCheck,
    tag: "Coaching",
    title: "Trainers, workouts & diets",
    detail: "Assign trainers, daily workout splits, and macro-tracked diet plans in one place.",
  },
  {
    icon: Trophy,
    tag: "Retention",
    title: "Men & Women leaderboards",
    detail: "Fair, separate attendance leaderboards and streaks that keep members coming back.",
  },
  {
    icon: Bell,
    tag: "Alerts",
    title: "Renewals & business ops",
    detail: "Track equipment, enquiries, expenses, and get real-time alerts before plans expire.",
  },
];

const HOW_IT_WORKS_ITEMS = [
  {
    num: "01",
    title: "Open your gym account",
    detail: "Enter your gym name, owner name, Gmail and password. Your isolated club workspace is ready immediately.",
  },
  {
    num: "02",
    title: "Set up plans & gate coordinates",
    detail: "Add your membership prices, trainers, and optional gate latitude/longitude for 100m QR verification.",
  },
  {
    num: "03",
    title: "Go live on every phone",
    detail: "Members scan at the gate, view their workouts and rank, while your front desk tracks every rupee.",
  },
];

const BENEFITS_STATS = [
  { value: "30s", label: "Rotating QR window", sub: "Cryptographically signed gate tokens" },
  { value: "100m", label: "Geofence radius", sub: "Verified check-ins right at your door" },
  { value: "<2m", label: "Club onboarding", sub: "From signup to first enrolled member" },
  { value: "100%", label: "Tenant isolation", sub: "Every gym scoped by verified gym_id" },
];

const FAQS = [
  {
    q: "What is GymOS?",
    a: "GymOS is a multi-gym operating system that brings members, rotating gate QR attendance, payments, trainers, workouts, diets, and leaderboards into one dark-mode workspace.",
  },
  {
    q: "How does the Gate QR attendance work?",
    a: "Your front desk displays /dashboard/gate with live ENTRY and EXIT QR codes that refresh every 30 seconds. Members scan with their phone at /scan within 100m of your gym.",
  },
  {
    q: "Is each gym's data private?",
    a: "Yes. Every database query is strictly scoped by gym_id from the verified session. Members only see their own plan, visits, payments, workout, and diet.",
  },
  {
    q: "Do members need to download a native app?",
    a: "No. Everything runs smoothly at 60 FPS in mobile and desktop browsers with zero installation required.",
  },
  {
    q: "Can we still check members in manually at the desk?",
    a: "Yes. The front-desk Attendance screen keeps manual check-in and check-out by name or phone alongside the Gate QR flow.",
  },
];

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeFloor, setActiveFloor] = useState(0);
  void isAuthenticated;

  const scrollToFloor = (idx: number) => {
    const secs = document.querySelectorAll<HTMLElement>("section[data-floor]");
    const target = secs[idx];
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    const onScroll = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>("section[data-floor]"));
      if (secs.length === 0) return;
      const mid = window.scrollY + window.innerHeight * 0.42;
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

  // GSAP ScrollTrigger scroll-based zoom, parallax, and reveal animations
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Hero ambient background zoom from 1 -> 1.15 linked to scroll progress
        gsap.fromTo(
          ".hero-ambient",
          { scale: 1 },
          {
            scale: 1.15,
            ease: "none",
            scrollTrigger: {
              trigger: ".hero-section",
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          }
        );

        // Hero foreground subtle depth drift
        gsap.to(".hero-content", {
          y: -48,
          opacity: 0.72,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero-section",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        // 2. Headings fade-up + slight scale
        gsap.utils.toArray<HTMLElement>(".gsap-heading").forEach((el) => {
          gsap.fromTo(
            el,
            { y: 28, scale: 0.96, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            }
          );
        });

        // 3. Feature cards scroll-triggered scale & opacity
        gsap.fromTo(
          ".gsap-feature-card",
          { y: 30, scale: 0.94, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".features-grid",
              start: "top 82%",
              once: true,
            },
          }
        );

        // 4. How It Works steps reveal
        gsap.fromTo(
          ".gsap-step-row",
          { x: -20, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.12,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".steps-list",
              start: "top 82%",
              once: true,
            },
          }
        );

        // 5. Dashboard preview smooth scroll-linked zoom as it enters viewport
        gsap.fromTo(
          ".gsap-preview-zoom",
          { scale: 0.92, opacity: 0.75 },
          {
            scale: 1.03,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ".gsap-preview-zoom",
              start: "top 88%",
              end: "center 38%",
              scrub: true,
            },
          }
        );

        // 6. Benefits stats scale & opacity reveal
        gsap.fromTo(
          ".gsap-stat-card",
          { y: 24, scale: 0.94, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.6,
            stagger: 0.09,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".benefits-grid",
              start: "top 82%",
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  const sectionShell =
    "relative z-10 py-[64px] sm:py-[96px] px-4 sm:px-[24px] min-[901px]:py-[120px] min-[901px]:pr-[56px] min-[901px]:pl-[180px]";

  return (
    <div ref={rootRef} className="relative text-[var(--fg)]">
      <PublicHeader />

      {/* Left Floor Indicator */}
      <aside
        className="fixed left-[28px] top-1/2 -translate-y-1/2 z-20 flex flex-col gap-[14px] hud-mono max-[900px]:hidden"
        aria-label="Section indicator"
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

      {/* Bottom-Left Section Counter */}
      <div
        className="fixed left-[28px] bottom-[18px] z-20 pointer-events-none hud-mono max-[900px]:hidden"
        aria-hidden="true"
      >
        0{activeFloor + 1}/07 // {FLOORS[activeFloor]?.name}
      </div>

      <main className="overflow-x-clip">
        {/* 1. HERO SECTION */}
        <section
          data-floor="0"
          className="hero-section relative z-10 min-h-screen flex items-center overflow-hidden pt-[96px] pb-[56px] px-4 sm:px-[24px] min-[901px]:pt-[110px] min-[901px]:pb-[80px] min-[901px]:pr-[56px] min-[901px]:pl-[180px]"
        >
          {/* Scroll-zooming atmospheric backdrop */}
          <div
            aria-hidden="true"
            className="hero-ambient pointer-events-none absolute inset-0 -z-10 will-change-transform"
            style={{
              background:
                "radial-gradient(58% 58% at 72% 40%, color-mix(in srgb, var(--g1) 14%, transparent), transparent 70%), radial-gradient(50% 50% at 22% 72%, color-mix(in srgb, var(--g2) 12%, transparent), transparent 72%)",
            }}
          />

          <div className="hero-content w-full max-w-[680px] max-[640px]:bg-[var(--bg)]/65 max-[640px]:backdrop-blur-[8px] max-[640px]:p-5 max-[640px]:border max-[640px]:border-[var(--line)]">
            <div className="inline-flex items-center gap-2 border border-[var(--line)] bg-[var(--bg-secondary)]/80 px-3 py-1.5 hud-mono text-[var(--acc)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--acc)] shrink-0" />
              <span>{"// Multi-gym 3D operating system"}</span>
            </div>
            <h1 className="mt-4 sm:mt-5 mb-4 sm:mb-6 text-[clamp(34px,8.5vw,84px)] leading-[1.03] tracking-[-0.03em] font-bold">
              Open an account. <em className="em-grad">Run your whole gym.</em>
            </h1>
            <p className="text-[15px] sm:text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-6 sm:mb-8 max-w-[540px]">
              Members, 30-second rotating Gate QR check-ins, UPI & card billing, trainers, workouts,
              and fair leaderboards in one dark-mode workspace.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <MagneticButton href="/register" variant="primary" className="w-full sm:w-auto">
                Open your gym account
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <MagneticButton href="/login" variant="outline" className="w-full sm:w-auto">
                Sign in to existing club
              </MagneticButton>
            </div>
            <div className="hud-mono mt-6 sm:mt-7 text-[var(--mut)]">
              Tenant-isolated · 30s Gate QR · 60 FPS WebGL
            </div>
          </div>
        </section>

        {/* 2. FEATURES SECTION */}
        <section data-floor="1" className={sectionShell}>
          <div className="max-w-[1040px]">
            <div className="gsap-heading">
              <div className="hud-mono text-[var(--acc)]">02 // Features</div>
              <h2 className="mt-3 mb-4 text-[clamp(32px,4.2vw,58px)] leading-[1.04] tracking-[-0.03em] font-bold">
                All you need <em className="em-grad">in one place.</em>
              </h2>
              <p className="text-[16px] text-[var(--mut)] max-w-[540px] mb-10 leading-relaxed">
                Replace scattered spreadsheets and notebooks with a single system built for owners,
                front desk staff, trainers, and members.
              </p>
            </div>

            <div className="features-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.title}
                    className="gsap-feature-card border border-[var(--line)] bg-[var(--bg-secondary)]/85 backdrop-blur-md p-6 transition-colors hover:border-[var(--acc)]/60"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="inline-flex items-center justify-center w-9 h-9 border border-[var(--line)] text-[var(--acc)]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="hud-mono">{card.tag}</span>
                    </div>
                    <h3 className="text-[19px] font-semibold text-[var(--fg)] mb-2">
                      {card.title}
                    </h3>
                    <p className="text-[14px] leading-relaxed text-[var(--mut)]">{card.detail}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS SECTION */}
        <section data-floor="2" className={sectionShell}>
          <div className="max-w-[760px]">
            <div className="gsap-heading">
              <div className="hud-mono text-[var(--acc)]">03 // How it works</div>
              <h2 className="mt-3 mb-4 text-[clamp(32px,4.2vw,58px)] leading-[1.04] tracking-[-0.03em] font-bold">
                Three steps. <em className="em-grad">Your gym is ready.</em>
              </h2>
              <p className="text-[16px] text-[var(--mut)] max-w-[520px] mb-8 leading-relaxed">
                From creating your workspace to scanning your first member at the gate.
              </p>
            </div>

            <div className="steps-list">
              {HOW_IT_WORKS_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`gsap-step-row grid grid-cols-[36px_1fr] sm:grid-cols-[52px_1fr] py-5 sm:py-6 border-t border-[var(--line)] ${
                    idx === HOW_IT_WORKS_ITEMS.length - 1 ? "border-b" : ""
                  }`}
                >
                  <span className="hud-mono text-[var(--acc)] pt-1">{item.num}</span>
                  <div>
                    <h3 className="text-[clamp(20px,2vw,25px)] font-semibold mb-1.5 text-[var(--fg)]">
                      {item.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-[var(--mut)]">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. DASHBOARD PREVIEW SECTION (SCROLL-ZOOMING INTERFACE) */}
        <section data-floor="3" className={sectionShell}>
          <div className="max-w-[1040px]">
            <div className="gsap-heading">
              <div className="hud-mono text-[var(--acc)]">04 // Dashboard preview</div>
              <h2 className="mt-3 mb-4 text-[clamp(32px,4.2vw,58px)] leading-[1.04] tracking-[-0.03em] font-bold">
                See your gym <em className="em-grad">in one screen.</em>
              </h2>
              <p className="text-[16px] text-[var(--mut)] max-w-[540px] mb-9 leading-relaxed">
                Real-time revenue, daily attendance, expiring plans, and gate QR status without
                switching tabs.
              </p>
            </div>

            <div className="gsap-preview-zoom will-change-transform border border-[var(--line)] bg-[var(--bg-secondary)]/92 backdrop-blur-xl grid grid-cols-1 min-[801px]:grid-cols-[170px_1fr] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
              <div className="flex flex-row min-[801px]:flex-col flex-wrap gap-3 p-5 border-b min-[801px]:border-b-0 min-[801px]:border-r border-[var(--line)] hud-mono">
                <b className="text-[var(--acc)]">Overview</b>
                <span>Gate QR</span>
                <span>Members</span>
                <span>Plans</span>
                <span>Attendance</span>
                <span>Payments</span>
                <span>Trainers</span>
              </div>

              <div className="p-5 sm:p-6 min-w-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="border border-[var(--line)] bg-[var(--bg)]/65 p-4">
                    <b className="block text-[28px] text-[var(--acc)] leading-tight tabular-nums">
                      128
                    </b>
                    <span className="hud-mono">Active members</span>
                  </div>
                  <div className="border border-[var(--line)] bg-[var(--bg)]/65 p-4">
                    <b className="block text-[28px] text-[var(--fg)] leading-tight tabular-nums">
                      ₹2.4L
                    </b>
                    <span className="hud-mono">This month</span>
                  </div>
                  <div className="border border-[var(--line)] bg-[var(--bg)]/65 p-4">
                    <b className="block text-[28px] text-[var(--fg)] leading-tight tabular-nums">
                      9
                    </b>
                    <span className="hud-mono">Expiring soon</span>
                  </div>
                  <div className="border border-[var(--line)] bg-[var(--bg)]/65 p-4">
                    <b className="block text-[28px] text-[var(--acc)] leading-tight tabular-nums">
                      46
                    </b>
                    <span className="hud-mono">Came today</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div className="border border-[var(--line)] bg-[var(--bg)]/65 p-4">
                    <div className="flex items-center justify-between">
                      <span className="hud-mono">Revenue // 6 months</span>
                      <BarChart3 className="w-3.5 h-3.5 text-[var(--acc)]" />
                    </div>
                    <div className="flex items-end gap-2 h-[110px] mt-4">
                      {[42, 58, 50, 72, 66, 90].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-[var(--acc)] opacity-85"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="border border-[var(--line)] bg-[var(--bg)]/65 p-4">
                    <div className="flex items-center justify-between">
                      <span className="hud-mono">Gate check-ins // 7 days</span>
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--acc)]" />
                    </div>
                    <div className="flex items-end gap-2 h-[110px] mt-4">
                      {[55, 72, 64, 84, 92, 52, 46].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-[var(--fg)] opacity-75"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. BENEFITS & STATS SECTION */}
        <section data-floor="4" className={sectionShell}>
          <div className="max-w-[1040px]">
            <div className="gsap-heading">
              <div className="hud-mono text-[var(--acc)]">05 // Benefits</div>
              <h2 className="mt-3 mb-4 text-[clamp(32px,4.2vw,58px)] leading-[1.04] tracking-[-0.03em] font-bold">
                Built for speed, <em className="em-grad">security and scale.</em>
              </h2>
            </div>

            <div className="benefits-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
              {BENEFITS_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="gsap-stat-card border border-[var(--line)] bg-[var(--bg-secondary)]/85 p-6"
                >
                  <div className="text-[40px] font-bold tracking-tight text-[var(--acc)] tabular-nums leading-none mb-3">
                    {stat.value}
                  </div>
                  <div className="text-[16px] font-semibold text-[var(--fg)] mb-1">
                    {stat.label}
                  </div>
                  <p className="text-[13px] text-[var(--mut)] leading-relaxed">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FAQ SECTION */}
        <section data-floor="5" className={sectionShell}>
          <div className="max-w-[760px]">
            <div className="gsap-heading">
              <div className="hud-mono text-[var(--acc)]">06 // FAQ</div>
              <h2 className="mt-3 mb-6 text-[clamp(32px,4.2vw,58px)] leading-[1.04] tracking-[-0.03em] font-bold">
                Questions? <em className="em-grad">Answers.</em>
              </h2>
            </div>

            <div>
              {FAQS.map((item) => (
                <details key={item.q} className="forge-details">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA SECTION */}
        <section data-floor="6" className={sectionShell}>
          <div className="gsap-heading max-w-[680px] border border-[var(--line)] bg-[var(--bg-secondary)]/85 backdrop-blur-md p-6 sm:p-10 lg:p-12">
            <div className="hud-mono text-[var(--acc)]">07 // Launch</div>
            <h2 className="mt-3 mb-4 text-[clamp(32px,4.4vw,60px)] leading-[1.02] tracking-[-0.03em] font-bold">
              Open your <em className="em-grad">gym account.</em>
            </h2>
            <p className="text-[16px] leading-[1.6] text-[var(--mut)] mb-7 max-w-[500px]">
              Start today. Your gym’s data stays private, and only your team and members can access
              what their role permits.
            </p>
            <div className="flex flex-wrap gap-3">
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

      {/* 8. FOOTER */}
      <PublicFooter />
    </div>
  );
}
