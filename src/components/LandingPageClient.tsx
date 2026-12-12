"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Anton, Archivo } from "next/font/google";
import { useReducedMotion } from "motion/react";
import ScrollExpand from "@/components/ui/ScrollExpand";
import { Tilt3DCard } from "@/components/ui/Tilt3DCard";
import { PublicHeader, PublicFooter } from "@/components/ui/PublicChrome";

const display = Anton({ subsets: ["latin"], weight: "400" });
const body = Archivo({ subsets: ["latin"] });

const HERO = "/assets/images/gym-interior.webp";
const LIFT = "/assets/images/workout-strength.webp";

const theme = {
  "--bg": "#14161a",
  "--fg": "#f3f4f1",
  "--mut": "#b4b8bf",
  "--line": "rgba(255,255,255,.16)",
  "--acc": "#f5c400",
  "--acc-fg": "#14161a",
} as React.CSSProperties;

const STEPS = [
  ["Make your account", "Type your gym name, your name, email and password.", "bg-[#d7262b] text-white"],
  ["Add your plans", "Put in your fees and trainers. Add gym location for QR entry.", "bg-[#1d4ed8] text-white"],
  ["Start using it", "Members scan the QR at the gate. You see who came and who paid.", "bg-[#f5c400] text-[#14161a]"],
];

const WORK = [
  ["Members", "Add a member, pick a plan and get their login with a temporary password."],
  ["Gate QR attendance", "Entry and exit codes change every 30 seconds. The phone must be within 100 metres of the gym."],
  ["Fees and plans", "Make your own plans. Save cash, UPI, card and bank payments with receipt numbers."],
  ["Trainers and staff", "Give them logins and see their attendance."],
  ["Workout and diet", "Make plans and give them to members."],
  ["Gym work", "Equipment, enquiries, expenses, reports and renewal reminders."],
];

const ROLES = [
  ["Owner", "Runs members, money, trainers and settings."],
  ["Front desk", "Shows the gate QR, marks attendance, takes payments and handles enquiries."],
  ["Trainer", "Scans in and out at the gate."],
  ["Member", "Sees days left, visits, rank, payments, workout and diet."],
];

const GATE = [
  "The gym shows the QR on its screen.",
  "You scan it with your phone.",
  "GYMTRIX checks your login, plan and location.",
  "Your entry is saved.",
];

const FAQS = [
  ["Do members need to install an app?", "No. It opens in the phone browser."],
  ["Can someone scan from home?", "No. The phone must be within 100 metres of the gym."],
  ["Can other gyms see my data?", "No. Each gym sees only its own data."],
  ["What if a member cannot scan?", "Your front desk can mark attendance by name or phone."],
  ["What if someone forgets the password?", "They can ask for a reset link. It works once, for 30 minutes."],
];

const button =
  "inline-block rounded-sm px-7 py-4 font-bold transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4";
const heading = `${display.className} uppercase leading-[0.95] text-[clamp(38px,6vw,88px)]`;

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const still = useReducedMotion();
  const href = isAuthenticated ? "/dashboard" : "/register";
  const label = isAuthenticated ? "Go to dashboard" : "Add your gym";

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 3D perspective card & section entrances
        gsap.utils.toArray<HTMLElement>(".reveal-3d").forEach((el) => {
          gsap.fromTo(
            el,
            {
              opacity: 0,
              y: 36,
              rotateX: 10,
              transformPerspective: 1000,
              transformOrigin: "center bottom",
            },
            {
              opacity: 1,
              y: 0,
              rotateX: 0,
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

        // Staggered 3D tile reveal for Gate steps & Role cards
        gsap.fromTo(
          ".gate-card-3d",
          { opacity: 0, y: 28, rotateY: -8, transformPerspective: 900 },
          {
            opacity: 1,
            y: 0,
            rotateY: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".gate-grid",
              start: "top 84%",
              once: true,
            },
          }
        );

        gsap.fromTo(
          ".role-card-3d",
          { opacity: 0, y: 26, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".roles-grid",
              start: "top 84%",
              once: true,
            },
          }
        );

        // Clip-path + depth zoom on training split photo
        gsap.fromTo(
          ".split-photo-3d",
          { clipPath: "inset(10% 0% 10% 0%)", scale: 1.12 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ".split-photo-3d",
              start: "top 90%",
              end: "center 40%",
              scrub: true,
            },
          }
        );

        // Scroll-linked horizontal shift on marquee ribbon
        gsap.to(".velocity-ribbon", {
          xPercent: -18,
          ease: "none",
          scrollTrigger: {
            trigger: ".velocity-ribbon",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <div ref={rootRef} style={theme} className={`${body.className} relative z-10 text-[#14161a]`}>
      <PublicHeader />
      <main className="overflow-x-clip">
        {/* 3D WebGL stage peeks behind the expanding frame */}
        <section className="bg-[#14161a]/70 text-white backdrop-blur-[1px]">
          <ScrollExpand
            useWindowScroll
            src={HERO}
            alt="Inside a gym"
            title="Run your gym with GYMTRIX."
            scrollHint="Scroll down"
            startWidth={82}
            startHeight={66}
            startRadius={4}
            mediaZoom={1.2}
            enabled={!still}
            scrollDistance={still ? 0 : 1}
            holdDistance={still ? 0 : 0.3}
            className="!h-auto"
          >
            <p className="max-w-md text-xl">Members, fees and attendance in one place.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={href} className={`${button} bg-[#f5c400] text-[#14161a]`}>
                {label}
              </Link>
              {!isAuthenticated && (
                <Link href="/login" className={`${button} border border-white`}>
                  Sign in
                </Link>
              )}
            </div>
          </ScrollExpand>
        </section>

        {/* Scroll-linked kinetic ticker */}
        <div className="overflow-hidden border-y border-white/15 bg-[#0e1013] py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-[#f5c400]">
          <div className="velocity-ribbon whitespace-nowrap will-change-transform">
            GYMTRIX &nbsp;•&nbsp; MULTI-GYM SAAS &nbsp;•&nbsp; 30S GATE QR &nbsp;•&nbsp; 100M GEOFENCE &nbsp;•&nbsp; MEMBER PORTAL &nbsp;•&nbsp; TRAINER ATTENDANCE &nbsp;•&nbsp; GYMTRIX &nbsp;•&nbsp; MULTI-GYM SAAS &nbsp;•&nbsp; 30S GATE QR &nbsp;•&nbsp; 100M GEOFENCE &nbsp;•&nbsp; MEMBER PORTAL
          </div>
        </div>

        {/* 3-Step Interactive 3D Tilt Grid */}
        <section className="grid md:grid-cols-3 bg-[#f3f4f1]" aria-label="How to start">
          {STEPS.map(([title, text, colour], i) => (
            <Tilt3DCard
              key={title}
              maxTilt={6}
              className={`${colour} flex min-h-72 flex-col justify-between gap-10 p-8 sm:p-12`}
            >
              <span className={`${display.className} text-7xl`}>{i + 1}</span>
              <div>
                <h2 className="text-2xl font-bold">{title}</h2>
                <p className="mt-2 max-w-xs">{text}</p>
              </div>
            </Tilt3DCard>
          ))}
        </section>

        {/* Dark 3D Stage Section: Gate QR */}
        <section className="bg-[#14161a]/88 backdrop-blur-sm px-5 py-24 text-white sm:px-12">
          <h2 className={`${heading} reveal-3d`}>Scan at the gate</h2>
          <ol className="gate-grid mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {GATE.map((text, i) => (
              <li key={text} className="gate-card-3d">
                <Tilt3DCard
                  maxTilt={8}
                  className="h-full border-t-8 border-[#f5c400] bg-white/[0.03] p-6 pt-5 text-xl"
                >
                  <span className={`${display.className} block text-5xl text-[#f5c400] mb-2`}>
                    {i + 1}
                  </span>
                  {text}
                </Tilt3DCard>
              </li>
            ))}
          </ol>
        </section>

        {/* Sticky Editorial Feature Breakdown */}
        <section className="grid gap-12 bg-[#f3f4f1] px-5 py-24 sm:px-12 lg:grid-cols-[2fr_3fr]">
          <h2 className={`${heading} reveal-3d lg:sticky lg:top-24 lg:self-start`}>
            What you can do here
          </h2>
          <dl>
            {WORK.map(([term, text]) => (
              <div
                key={term}
                className="reveal-3d grid gap-2 border-t-2 border-[#14161a] py-7 sm:grid-cols-[14rem_1fr]"
              >
                <dt className="text-2xl font-bold">{term}</dt>
                <dd className="text-lg text-[#454a52]">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Split Photo Depth Wipe */}
        <section className="grid bg-[#1d4ed8] text-white md:grid-cols-2 overflow-hidden">
          <div className="overflow-hidden">
            <img
              src={LIFT}
              alt="A person training with weights"
              loading="lazy"
              className="split-photo-3d h-full max-h-[640px] w-full object-cover will-change-transform"
            />
          </div>
          <div className="reveal-3d self-center p-8 sm:p-16">
            <h2 className={heading}>Who came the most?</h2>
            <p className="mt-6 max-w-md text-lg">
              Attendance leaderboards for men and women are kept separate. Members can see their
              rank and streak.
            </p>
          </div>
        </section>

        {/* 4-Role 3D Tilt Cards */}
        <section className="bg-[#f3f4f1] px-5 py-24 sm:px-12">
          <h2 className={`${heading} reveal-3d`}>One gym, four logins</h2>
          <div className="roles-grid mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map(([role, text]) => (
              <div key={role} className="role-card-3d">
                <Tilt3DCard
                  maxTilt={7}
                  className="h-full border border-[#14161a]/15 bg-white p-6 shadow-sm"
                >
                  <h3 className={`${display.className} text-4xl uppercase text-[#d7262b]`}>
                    {role}
                  </h3>
                  <p className="mt-3 text-lg">{text}</p>
                </Tilt3DCard>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-[#f3f4f1] px-5 py-24">
          <div className="mx-auto max-w-3xl">
            <h2 className={`${heading} reveal-3d`}>Common questions</h2>
            <div className="mt-10">
              {FAQS.map(([q, a]) => (
                <details key={q} className="border-b border-black/25 py-5">
                  <summary className="cursor-pointer text-xl font-bold">{q}</summary>
                  <p className="mt-3 text-[#454a52]">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-[#f5c400] px-5 py-24 text-center">
          <h2 className={`${heading} reveal-3d`}>Ready to start?</h2>
          <Link href={href} className={`${button} mt-8 bg-[#14161a] text-white`}>
            {label}
          </Link>
        </section>
      </main>
      <div className="bg-[#14161a] text-[var(--fg)]">
        <PublicFooter />
      </div>
    </div>
  );
}
