"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

interface DietPlan {
  id: number;
  title: string;
  goal: string;
  daily_calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  meals_summary: string;
}

export default function DietsPage() {
  const [diets, setDiets] = useState<DietPlan[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("Fat Loss");
  const [calories, setCalories] = useState(2000);
  const [protein, setProtein] = useState(150);
  const [carbs, setCarbs] = useState(200);
  const [fat, setFat] = useState(60);
  const [meals, setMeals] = useState("");

  async function load() {
    const res = await fetch("/api/diets");
    const data = await res.json();
    setDiets(data.diets || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/diets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        goal,
        daily_calories: calories,
        protein_grams: protein,
        carbs_grams: carbs,
        fat_grams: fat,
        meals_summary: meals,
      }),
    });
    if (res.ok) {
      setShowModal(false);
      setTitle("");
      setMeals("");
      load();
    }
  }

  async function remove(id: number) {
    await fetch(`/api/diets?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Diet & Nutrition Plans"
        description="Calorie targets, macro splits, and daily meal templates."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Diet Plan
          </button>
        }
      />

      <div className="rounded-lg glass-card overflow-hidden flex items-center gap-4 p-3">
        <img
          src="/assets/images/healthy-nutrition.webp"
          alt="Nutrition Programming"
          className="w-20 h-14 object-cover rounded-md shrink-0 opacity-85"
        />
        <div>
          <p className="text-xs font-medium text-[var(--fg)]">Macro-Balanced Nutrition Library</p>
          <p className="text-[11px] text-[var(--mut)]">
            Calorie and protein/carb/fat breakdowns tailored for recomposition, fat loss, and hypertrophy.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {diets.map((d) => (
          <div
            key={d.id}
            className="rounded-lg glass-card p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded glass-card text-[var(--acc)]">
                {d.daily_calories} kcal/day
              </span>
              <button
                onClick={() => remove(d.id)}
                className="p-1 rounded text-[var(--mut)] hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--fg)]">{d.title}</h3>
              <p className="text-xs text-[var(--mut)]">{d.goal}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--line)] text-center">
              <div className="rounded bg-[#0B0C0F] p-2">
                <p className="text-[10px] text-[var(--mut)] uppercase">Protein</p>
                <p className="text-xs font-mono text-[var(--fg)]">{d.protein_grams}g</p>
              </div>
              <div className="rounded bg-[#0B0C0F] p-2">
                <p className="text-[10px] text-[var(--mut)] uppercase">Carbs</p>
                <p className="text-xs font-mono text-[var(--fg)]">{d.carbs_grams}g</p>
              </div>
              <div className="rounded bg-[#0B0C0F] p-2">
                <p className="text-[10px] text-[var(--mut)] uppercase">Fat</p>
                <p className="text-xs font-mono text-[var(--fg)]">{d.fat_grams}g</p>
              </div>
            </div>
            <p className="text-xs text-[var(--mut)] leading-relaxed">{d.meals_summary}</p>
          </div>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Create Diet Plan" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Plan Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Goal</label>
              <input
                required
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Daily Calories</label>
              <input
                type="number"
                required
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)]">Protein (g)</label>
              <input
                type="number"
                value={protein}
                onChange={(e) => setProtein(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Carbs (g)</label>
              <input
                type="number"
                value={carbs}
                onChange={(e) => setCarbs(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Fat (g)</label>
              <input
                type="number"
                value={fat}
                onChange={(e) => setFat(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Meal Breakdown *</label>
            <textarea
              required
              rows={3}
              value={meals}
              onChange={(e) => setMeals(e.target.value)}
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
              Save Diet Plan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
