const DOT_COLORS: Record<string, string> = {
  active: "bg-[var(--acc)]",
  paid: "bg-[var(--acc)]",
  converted: "bg-[var(--acc)]",
  frozen: "bg-sky-400",
  trial: "bg-sky-400",
  on_leave: "bg-amber-400",
  pending: "bg-amber-400",
  contacted: "bg-amber-400",
  new: "bg-indigo-400",
  expired: "bg-rose-400",
  lost: "bg-rose-400",
  refunded: "bg-rose-400",
  inactive: "bg-zinc-500",
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const dot = DOT_COLORS[key] || "bg-zinc-400";
  const label = status.replace(/_/g, " ");

  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] text-[11px] font-medium text-[var(--fg)] capitalize">
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
