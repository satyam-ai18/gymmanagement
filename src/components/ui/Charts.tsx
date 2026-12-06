"use client";

import { motion } from "motion/react";

export interface ChartPoint {
  label: string;
  value: number;
}

export function BarChart({
  data,
  unitPrefix = "",
  accentColor = "var(--acc)",
  height = 160,
}: {
  data: ChartPoint[];
  unitPrefix?: string;
  accentColor?: string;
  height?: number;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center text-xs text-zinc-500" style={{ height }}>
        No data available
      </div>
    );
  }

  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full" style={{ height }}>
      <div className="h-full flex items-end gap-2 pt-5 pb-6 relative">
        <div className="absolute inset-x-0 top-5 bottom-6 flex flex-col justify-between pointer-events-none">
          <div className="border-t border-dashed border-[var(--line)]" />
          <div className="border-t border-dashed border-[var(--line)]" />
          <div className="border-t border-[var(--line)]" />
        </div>

        {data.map((d, idx) => {
          const pct = Math.max(4, Math.round((d.value / max) * 100));
          return (
            <div key={d.label} className="flex-1 h-full flex flex-col items-center justify-end group relative">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1 px-1.5 py-0.5 bg-[var(--bg)] border border-[var(--line)] text-[10px] font-mono text-[var(--fg)] whitespace-nowrap z-10 pointer-events-none">
                {unitPrefix}
                {d.value.toLocaleString("en-IN")}
              </div>
              <div className="w-full max-w-[32px] h-full flex items-end justify-center">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${pct}%` }}
                  transition={{ duration: 0.45, delay: idx * 0.04, ease: "easeOut" }}
                  className="w-full rounded-t-[3px] opacity-85 group-hover:opacity-100 transition-opacity"
                  style={{
                    backgroundColor: d.value > 0 ? accentColor : "var(--line)",
                  }}
                />
              </div>
              <span className="mt-2 text-[11px] text-[var(--mut)] font-mono">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
