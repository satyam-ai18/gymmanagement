"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { BarChart } from "@/components/ui/Charts";

interface ReportsData {
  summary: {
    totalRevenueCents: number;
    totalExpensesCents: number;
    netBalanceCents: number;
  };
  expensesByCategory: Array<{ category: string; totalCents: number }>;
  revenueByPlan: Array<{ planName: string; revenueCents: number; txCount: number }>;
  enquiryFunnel: Array<{ status: string; count: number }>;
}

function formatInr(cents: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then((json) => setData(json));
  }, []);

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["Plan", "Transactions", "Revenue (INR)"],
      ...data.revenueByPlan.map((p) => [
        p.planName,
        String(p.txCount),
        String(Math.round(p.revenueCents / 100)),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gymos-revenue-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data) {
    return <div className="h-64 rounded-lg glass-card animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial & Operations Reports"
        description="Live PostgreSQL aggregation across revenue, expenses, plans, and enquiries."
        actions={
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md glass-card hover:border-[#2A2E39] text-xs font-medium text-[var(--fg)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Total Revenue"
          value={formatInr(data.summary.totalRevenueCents)}
          highlight="emerald"
        />
        <StatCard
          label="Total Operating Expenses"
          value={formatInr(data.summary.totalExpensesCents)}
          highlight="rose"
        />
        <StatCard
          label="Net Operating Balance"
          value={formatInr(data.summary.netBalanceCents)}
          highlight={data.summary.netBalanceCents >= 0 ? "emerald" : "amber"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg glass-card p-4 space-y-3">
          <h2 className="text-sm font-medium text-[var(--fg)]">Revenue by Membership Plan</h2>
          <BarChart
            data={data.revenueByPlan.map((p) => ({
              label: p.planName.split(" ")[0],
              value: Math.round(p.revenueCents / 100),
            }))}
            unitPrefix="₹"
            accentColor="#10b981"
          />
        </div>

        <div className="rounded-lg glass-card p-4 space-y-3">
          <h2 className="text-sm font-medium text-[var(--fg)]">Expenses by Category</h2>
          <BarChart
            data={data.expensesByCategory.map((e) => ({
              label: e.category,
              value: Math.round(e.totalCents / 100),
            }))}
            unitPrefix="₹"
            accentColor="#f43f5e"
          />
        </div>
      </div>
    </div>
  );
}
