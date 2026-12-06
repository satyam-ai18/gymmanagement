import { ArrowRight } from "lucide-react";
import { PublicPageShell } from "@/components/ui/PublicChrome";
import { MagneticButton } from "@/components/ui/MagneticButton";

const PREVIEW_HIGHLIGHTS = [
  { num: "01", title: "Know your numbers", detail: "Members, money and attendance at a glance." },
  { num: "02", title: "Never miss a renewal", detail: "See whose plan ends soon." },
  { num: "03", title: "Keep members excited", detail: "Men and Women leaderboards with points." },
];

export default function DashboardPreviewPage() {
  return (
    <PublicPageShell>
      <div className="hud-mono">{"// Dashboard preview"}</div>
      <h1 className="mt-3 mb-5 text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em] font-bold">
        See your gym <em className="not-italic text-[var(--acc)]">in one screen.</em>
      </h1>
      <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-7 max-w-[520px]">
        This is a demo with sample numbers. Your own dashboard shows your real gym.
      </p>

      <div className="border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] grid grid-cols-1 min-[801px]:grid-cols-[150px_1fr] mb-5">
        <div className="flex flex-row min-[801px]:flex-col flex-wrap gap-[10px] p-[18px] border-b min-[801px]:border-b-0 min-[801px]:border-r border-[var(--line)] hud-mono">
          <b className="text-[var(--acc)]">Overview</b>
          <span>Members</span>
          <span>Plans</span>
          <span>Attendance</span>
          <span>Payments</span>
          <span>Leaderboard</span>
          <span>Trainers</span>
        </div>

        <div className="p-[18px] min-w-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-[14px]">
            <div className="border border-[var(--line)] p-4">
              <b className="block text-[28px] text-[var(--acc)] leading-tight">128</b>
              <span className="hud-mono">Members now</span>
            </div>
            <div className="border border-[var(--line)] p-4">
              <b className="block text-[28px] text-[var(--acc)] leading-tight">₹2.4L</b>
              <span className="hud-mono">Money this month</span>
            </div>
            <div className="border border-[var(--line)] p-4">
              <b className="block text-[28px] text-[var(--acc)] leading-tight">9</b>
              <span className="hud-mono">Plans ending soon</span>
            </div>
            <div className="border border-[var(--line)] p-4">
              <b className="block text-[28px] text-[var(--acc)] leading-tight">46</b>
              <span className="hud-mono">Came today</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px] mt-[14px]">
            <div className="border border-[var(--line)] p-4">
              <span className="hud-mono">Money // 6 months</span>
              <div className="flex items-end gap-2 h-[120px] mt-[14px]">
                {[40, 55, 48, 70, 62, 85].map((h, i) => (
                  <i key={i} className="flex-1 bg-[var(--acc)] opacity-80" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
            <div className="border border-[var(--line)] p-4">
              <span className="hud-mono">Came // 7 days</span>
              <div className="flex items-end gap-2 h-[120px] mt-[14px]">
                {[55, 70, 62, 80, 90, 45, 38].map((h, i) => (
                  <i key={i} className="flex-1 bg-[var(--acc)] opacity-80" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[801px]:grid-cols-2 gap-x-[40px]">
        {PREVIEW_HIGHLIGHTS.map((item) => (
          <div key={item.num} className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
            <span className="hud-mono pt-1">{item.num}</span>
            <span>
              <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">{item.title}</h3>
              <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{item.detail}</p>
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 mt-7">
        <MagneticButton href="/login" variant="primary">
          Try the demo dashboard
          <ArrowRight className="w-3.5 h-3.5" />
        </MagneticButton>
      </div>
    </PublicPageShell>
  );
}
