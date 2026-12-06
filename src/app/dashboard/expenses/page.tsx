"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

interface Expense {
  id: number;
  title: string;
  category: string;
  amount_cents: number;
  expense_date: string;
  notes: string;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("utilities");
  const [amountRupees, setAmountRupees] = useState(2500);
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");

  async function load() {
    const res = await fetch("/api/expenses");
    const data = await res.json();
    setExpenses(data.expenses || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category,
        amount_rupees: amountRupees,
        expense_date: expenseDate,
        notes,
      }),
    });
    if (res.ok) {
      setShowModal(false);
      setTitle("");
      setNotes("");
      load();
    }
  }

  async function remove(id: number) {
    await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
    load();
  }

  const totalCents = expenses.reduce((sum, e) => sum + e.amount_cents, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Club Expenses"
        description={`Track facility operating costs · Total recorded: ₹${Math.round(totalCents / 100).toLocaleString("en-IN")}`}
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Expense
          </button>
        }
      />

      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Notes</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {expenses.map((ex) => (
                <tr key={ex.id} className="hover:bg-[#151820]">
                  <td className="px-4 py-3 font-medium text-[var(--fg)]">{ex.title}</td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded glass-card text-zinc-300">
                      {ex.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--mut)] tabular-nums">
                    {ex.expense_date.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 font-mono text-rose-300 tabular-nums">
                    ₹{Math.round(ex.amount_cents / 100).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--mut)]">{ex.notes || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => remove(ex.id)}
                      className="p-1.5 rounded-md hover:bg-rose-500/15 text-[var(--mut)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Record Expense" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Expense Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Water & Sanitization Supplies"
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="rent">Rent</option>
                <option value="utilities">Utilities</option>
                <option value="equipment">Equipment</option>
                <option value="salaries">Salaries</option>
                <option value="maintenance">Maintenance</option>
                <option value="marketing">Marketing</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Amount (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={amountRupees}
                onChange={(e) => setAmountRupees(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Date</label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-3.5 py-1.5 rounded-md text-xs bg-[#1B1F28] text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-zinc-950"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
