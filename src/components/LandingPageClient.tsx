"use client";

import Link from "next/link";
import { Anton, Archivo } from "next/font/google";
import { useReducedMotion } from "motion/react";
import ScrollExpand from "@/components/ui/ScrollExpand";
import { PublicHeader, PublicFooter } from "@/components/ui/PublicChrome";

const display = Anton({ subsets: ["latin"], weight: "400" });
const body = Archivo({ subsets: ["latin"] });

const HERO = "/assets/images/gym-interior.webp";
const LIFT = "/assets/images/workout-strength.webp";

const theme = {
  "--bg": "#14161a", "--fg": "#f3f4f1", "--mut": "#b4b8bf", "--line": "rgba(255,255,255,.16)",
  "--acc": "#f5c400", "--acc-fg": "#14161a",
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

const button = "inline-block rounded-sm px-7 py-4 font-bold focus-visible:outline-2 focus-visible:outline-offset-4";
const heading = `${display.className} uppercase leading-[0.95] text-[clamp(40px,6vw,88px)]`;

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const still = useReducedMotion();
  const href = isAuthenticated ? "/dashboard" : "/register";
  const label = isAuthenticated ? "Go to dashboard" : "Add your gym";

  return (
    <div style={theme} className={`${body.className} relative z-10 bg-[#f3f4f1] text-[#14161a]`}>
      <PublicHeader />
      <main className="overflow-x-clip">
        <section className="bg-[#14161a] text-white">
          <ScrollExpand useWindowScroll src={HERO} alt="Inside a gym" title="Run your gym with GYMTRIX."
            scrollHint="Scroll down" startWidth={82} startHeight={66} startRadius={4} mediaZoom={1.2}
            enabled={!still} scrollDistance={still ? 0 : 1} holdDistance={still ? 0 : 0.3} className="!h-auto">
            <p className="max-w-md text-xl">Members, fees and attendance in one place.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={href} className={`${button} bg-[#f5c400] text-[#14161a]`}>{label}</Link>
              {!isAuthenticated && <Link href="/login" className={`${button} border border-white`}>Sign in</Link>}
            </div>
          </ScrollExpand>
        </section>

        <section className="grid md:grid-cols-3" aria-label="How to start">
          {STEPS.map(([title, text, colour], i) => (
            <div key={title} className={`${colour} flex min-h-72 flex-col justify-between gap-10 p-8 sm:p-12`}>
              <span className={`${display.className} text-7xl`}>{i + 1}</span>
              <div>
                <h2 className="text-2xl font-bold">{title}</h2>
                <p className="mt-2 max-w-xs">{text}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="bg-[#14161a] px-5 py-24 text-white sm:px-12">
          <h2 className={heading}>Scan at the gate</h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {GATE.map((text, i) => (
              <li key={text} className="border-t-8 border-[#f5c400] pt-5 text-xl">
                <span className={`${display.className} block text-5xl`}>{i + 1}</span>
                {text}
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-12 px-5 py-24 sm:px-12 lg:grid-cols-[2fr_3fr]">
          <h2 className={`${heading} lg:sticky lg:top-24 lg:self-start`}>What you can do here</h2>
          <dl>
            {WORK.map(([term, text]) => (
              <div key={term} className="grid gap-2 border-t-2 border-[#14161a] py-7 sm:grid-cols-[14rem_1fr]">
                <dt className="text-2xl font-bold">{term}</dt>
                <dd className="text-lg text-[#454a52]">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid bg-[#1d4ed8] text-white md:grid-cols-2">
          <img src={LIFT} alt="A person training with weights" loading="lazy" className="h-full max-h-[640px] w-full object-cover" />
          <div className="self-center p-8 sm:p-16">
            <h2 className={heading}>Who came the most?</h2>
            <p className="mt-6 max-w-md text-lg">Attendance leaderboards for men and women are kept separate. Members can see their rank and streak.</p>
          </div>
        </section>

        <section className="px-5 py-24 sm:px-12">
          <h2 className={heading}>One gym, four logins</h2>
          <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map(([role, text]) => (
              <div key={role}>
                <h3 className={`${display.className} text-4xl uppercase text-[#d7262b]`}>{role}</h3>
                <p className="mt-3 text-lg">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-24">
          <h2 className={heading}>Common questions</h2>
          <div className="mt-10">
            {FAQS.map(([q, a]) => (
              <details key={q} className="border-b border-black/25 py-5">
                <summary className="cursor-pointer text-xl font-bold">{q}</summary>
                <p className="mt-3 text-[#454a52]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-[#f5c400] px-5 py-24 text-center">
          <h2 className={heading}>Ready to start?</h2>
          <Link href={href} className={`${button} mt-8 bg-[#14161a] text-white`}>{label}</Link>
        </section>
      </main>
      <div className="bg-[#14161a] text-[var(--fg)]"><PublicFooter /></div>
    </div>
  );
}
