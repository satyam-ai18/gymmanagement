import { PublicPageShell } from "@/components/ui/PublicChrome";

const VALUES = [
  { num: "01", title: "Simple", detail: "Easy words, easy screens. No training needed." },
  { num: "02", title: "Private", detail: "Every gym has its own space. Your data stays yours." },
  {
    num: "03",
    title: "Made for gyms",
    detail: "Built around real gym work: renewals, payments, trainers and members.",
  },
  { num: "04", title: "Always improving", detail: "We add the features gym owners ask for." },
];

export default function AboutPage() {
  return (
    <PublicPageShell>
      <div className="hud-mono">{"// About us"}</div>
      <h1 className="mt-3 mb-5 text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em] font-bold">
        Made to make gym work <em className="not-italic text-[var(--acc)]">easy.</em>
      </h1>
      <p className="text-[clamp(16px,1.35vw,19px)] leading-[1.6] text-[var(--mut)] mb-7 max-w-[520px]">
        Many gym owners still use notebooks, Excel and WhatsApp. It is slow and things get lost. We
        built GYMOS so any gym can run on one simple system.
      </p>

      <div className="grid grid-cols-1 min-[801px]:grid-cols-2 gap-x-[40px] mt-2">
        {VALUES.map((v) => (
          <div key={v.num} className="grid grid-cols-[44px_1fr] py-[18px] border-t border-[var(--line)]">
            <span className="hud-mono pt-1">{v.num}</span>
            <span>
              <h3 className="text-[clamp(19px,1.8vw,24px)] font-semibold mb-1.5">{v.title}</h3>
              <p className="text-[15px] leading-[1.5] text-[var(--mut)]">{v.detail}</p>
            </span>
          </div>
        ))}
      </div>

      <p className="hud-mono mt-5">Replace this text with your own story and team.</p>
    </PublicPageShell>
  );
}
