"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

interface Workout {
  id: number;
  title: string;
  goal: string;
  level: string;
  days_per_week: number;
  exercises_summary: string;
}

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("Strength & Hypertrophy");
  const [level, setLevel] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [days, setDays] = useState(4);
  const [exercises, setExercises] = useState("");

  async function load() {
    const res = await fetch("/api/workouts");
    const data = await res.json();
    setWorkouts(data.workouts || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        goal,
        level,
        days_per_week: days,
        exercises_summary: exercises,
      }),
    });
    if (res.ok) {
      setShowModal(false);
      setTitle("");
      setExercises("");
      load();
    }
  }

  async function remove(id: number) {
    await fetch(`/api/workouts?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workout Plans"
        description="Structured training templates for members and coaching staff."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Workout Plan
          </button>
        }
      />

      <div className="rounded-lg glass-card overflow-hidden flex items-center gap-4 p-3">
        <img
          src="/assets/images/workout-strength.webp"
          alt="Strength Programming"
          className="w-20 h-14 object-cover rounded-md shrink-0 opacity-85"
        />
        <div>
          <p className="text-xs font-medium text-[var(--fg)]">Strength &amp; Conditioning Templates</p>
          <p className="text-[11px] text-[var(--mut)]">
            Assign structured multi-day splits across beginner, intermediate, and advanced tracks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workouts.map((w) => (
          <div
            key={w.id}
            className="rounded-lg glass-card p-4 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded glass-card text-zinc-300">
                  {w.level} · {w.days_per_week}d/wk
                </span>
                <button
                  onClick={() => remove(w.id)}
                  className="p-1 rounded text-[var(--mut)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <h3 className="text-sm font-semibold text-[var(--fg)]">{w.title}</h3>
              <p className="text-xs text-[var(--acc)]">{w.goal}</p>
              <p className="text-xs text-[var(--mut)] leading-relaxed pt-2 border-t border-[var(--line)]">
                {w.exercises_summary}
              </p>
            </div>
          </div>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Create Workout Plan" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Plan Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Push / Pull / Legs"
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-xs text-[var(--mut)]">Goal</label>
              <input
                required
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Days/Wk</label>
              <input
                type="number"
                min={1}
                max={7}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as "beginner" | "intermediate" | "advanced")}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Key Exercises *</label>
            <textarea
              required
              rows={3}
              value={exercises}
              onChange={(e) => setExercises(e.target.value)}
              placeholder="Bench Press, Barbell Row, Squat, RDL..."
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
              Save Workout
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
