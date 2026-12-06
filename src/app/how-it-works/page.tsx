import { ArrowRight } from "lucide-react";
import { PublicPageShell } from "@/components/ui/PublicChrome";
import { MagneticButton } from "@/components/ui/MagneticButton";

const STEPS = [
  {
    num: "01",
    title: "Open your account",
    detail: "Add your gym name, your name, email and a password. Your gym space is ready at once.",
  },
  {
    num: "02",
    title: "Fill in your gym",
    detail: "Add your city, branches and your first plan. Choose if you want the leaderboard.",
  },
  {
    num: "03",
    title: "Start managing",
    detail: "Add members, take payments and mark attendance. Add trainers when you are ready.",
  },
  {
    num: "04",
    title: "Grow every month",
    detail: "Check reports, send renewal alerts and run challenges so members stay.",
  },
];

export default function HowItWorksPage() {
  return (
    <PublicPageShell>
      <div className="hud-mono">{"// How it works"}</div>
      <h1 className="mt-3 mb-5 text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em] font-bold">
        Three steps. <em className="not-italic text-[var(--acc)]">Your gym is live.</em>
      </h1>
      <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-7 max-w-[520px]">
        No training needed. Most owners finish setup in a few minutes.
      </p>

      <div className="grid grid-cols-1 min-[801px]:grid-cols-2 gap-x-[40px] mt-2">
        {STEPS.map((s) => (
          <div key={s.num} className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
            <span className="hud-mono pt-1">{s.num}</span>
            <span>
              <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">{s.title}</h3>
              <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{s.detail}</p>
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 mt-7">
        <MagneticButton href="/register" variant="primary">
          Open your gym account
          <ArrowRight className="w-3.5 h-3.5" />
        </MagneticButton>
        <MagneticButton href="/login" variant="outline">
          Sign in
        </MagneticButton>
      </div>
    </PublicPageShell>
  );
}
