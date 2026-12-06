"use client";

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  highlight = "neutral",
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  highlight?: "neutral" | "emerald" | "amber" | "rose";
}) {
  const valueColor =
    highlight === "amber"
      ? "text-amber-300"
      : highlight === "rose"
        ? "text-rose-300"
        : highlight === "emerald"
          ? "text-[var(--acc)]"
          : "text-[var(--fg)]";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="glass-card p-4 transition-colors hover:border-[var(--acc)]"
    >
      <div className="flex items-center justify-between">
        <span className="hud-mono">{label}</span>
        {Icon && <Icon className="w-3.5 h-3.5 text-[var(--acc)]" />}
      </div>
      <div className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${valueColor}`}>
        {value}
      </div>
      {subtext && <p className="mt-1 text-[12px] text-[var(--mut)] truncate">{subtext}</p>}
    </motion.div>
  );
}
