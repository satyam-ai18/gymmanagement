import { ArrowRight } from "lucide-react";
import { PublicPageShell } from "@/components/ui/PublicChrome";
import { MagneticButton } from "@/components/ui/MagneticButton";

const FEATURES = [
  { num: "01", title: "Members", detail: "Keep every member in one list. Add, search, pause or edit anyone." },
  { num: "02", title: "Plans & Payments", detail: "Make your own plans. Take cash, card or UPI. Every payment gets a receipt number." },
  { num: "03", title: "Attendance", detail: "Mark who came today. See who is missing for many days." },
  { num: "04", title: "Trainers", detail: "Add trainer timings and their clients. Know who trains whom." },
  { num: "05", title: "Workouts & Diets", detail: "Make workout and diet plans once. Give them to any member." },
  { num: "06", title: "Leaderboard", detail: "Separate Men and Women boards. Points and badges bring members back." },
  { num: "07", title: "Equipment", detail: "Know what is low in stock and what needs repair." },
  { num: "08", title: "Enquiries", detail: "Save every new person who asks about your gym. Follow up until they join." },
  { num: "09", title: "Expenses & Reports", detail: "Write down rent and bills. See your real profit." },
  { num: "10", title: "Alerts", detail: "Get a message before plans end and when fees are due." },
];

export default function FeaturesPage() {
  return (
    <PublicPageShell>
      <div className="hud-mono">{"// Features"}</div>
      <h1 className="mt-3 mb-5 text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em] font-bold">
        Everything a gym <em className="not-italic text-[var(--acc)]">needs.</em>
      </h1>
      <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-7 max-w-[520px]">
        One place for the whole gym. Simple words, simple screens.
      </p>

      <div className="grid grid-cols-1 min-[801px]:grid-cols-2 gap-x-[40px] mt-2">
        {FEATURES.map((f) => (
          <div key={f.num} className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
            <span className="hud-mono pt-1">{f.num}</span>
            <span>
              <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">{f.title}</h3>
              <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{f.detail}</p>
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
