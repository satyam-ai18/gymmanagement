import { ArrowRight } from "lucide-react";
import { PublicPageShell } from "@/components/ui/PublicChrome";
import { MagneticButton } from "@/components/ui/MagneticButton";

const FAQS = [
  {
    q: "What is GYMOS?",
    a: "It is software that runs your gym. Members, payments, trainers, attendance and leaderboard are all in one place.",
  },
  {
    q: "Who can use it?",
    a: "Any gym, PT studio, CrossFit box or yoga studio. One gym or many.",
  },
  {
    q: "Is my data safe?",
    a: "Yes. Every gym gets its own private space. Other gyms can never see your data. Staff only see what their role allows.",
  },
  {
    q: "Can I run more than one branch?",
    a: "Yes. You tell us how many branches you have when you set up.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. It works in the browser on your phone or computer.",
  },
  {
    q: "How do I start?",
    a: "Open an account, answer a few easy questions, and add your first plan. Then add members.",
  },
  {
    q: "Can I bring my old member list?",
    a: "Excel import is coming soon. Until then you can add members one by one.",
  },
  {
    q: "How much does it cost?",
    a: "Pricing will be shared soon. You can try the demo dashboard first.",
  },
];

export default function FaqPage() {
  return (
    <PublicPageShell>
      <div className="hud-mono">{"// FAQ"}</div>
      <h1 className="mt-3 mb-5 text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em] font-bold">
        Questions? <em className="not-italic text-[var(--acc)]">Answers.</em>
      </h1>

      <div className="mt-4">
        {FAQS.map((item) => (
          <details key={item.q} className="forge-details">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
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
