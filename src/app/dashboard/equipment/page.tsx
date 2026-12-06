"use client";

import { useEffect, useState } from "react";
import { Plus, Wrench, Trash2, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";

interface EquipmentItem {
  id: number;
  name: string;
  category: string;
  quantity: number;
  min_stock: number;
  condition: "excellent" | "good" | "needs_maintenance" | "out_of_order";
  last_maintained_at: string | null;
  notes: string;
}

export default function EquipmentPage() {
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Strength");
  const [quantity, setQuantity] = useState(2);
  const [minStock, setMinStock] = useState(1);
  const [condition, setCondition] = useState<EquipmentItem["condition"]>("good");
  const [notes, setNotes] = useState("");

  async function load() {
    const res = await fetch("/api/equipment");
    const data = await res.json();
    setItems(data.equipment || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/equipment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        quantity,
        min_stock: minStock,
        condition,
        notes,
      }),
    });
    if (res.ok) {
      setShowModal(false);
      setName("");
      setNotes("");
      load();
    }
  }

  async function markMaintained(id: number) {
    await fetch("/api/equipment", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, markMaintained: true }),
    });
    load();
  }

  async function adjustQty(id: number, qty: number) {
    await fetch("/api/equipment", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, quantity: Math.max(0, qty) }),
    });
    load();
  }

  async function remove(id: number) {
    await fetch(`/api/equipment?id=${id}`, { method: "DELETE" });
    load();
  }

  const lowStockCount = items.filter((i) => i.quantity <= i.min_stock).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Equipment & Inventory"
        description="Track gym floor assets, stock levels, condition status, and maintenance logs."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Equipment
          </button>
        }
      />

      {lowStockCount > 0 && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {lowStockCount} inventory item(s) at or below minimum stock threshold.
        </div>
      )}

      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Equipment</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Stock</th>
                <th className="px-4 py-2.5">Condition</th>
                <th className="px-4 py-2.5">Last Maintained</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {items.map((item) => {
                const isLow = item.quantity <= item.min_stock;
                return (
                  <tr key={item.id} className="hover:bg-[#151820]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--fg)]">{item.name}</p>
                      <p className="text-[11px] text-[var(--mut)]">{item.notes || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{item.category}</td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2 font-mono text-xs">
                        <button
                          onClick={() => adjustQty(item.id, item.quantity - 1)}
                          className="w-5 h-5 rounded bg-[#1B1F28] text-zinc-300 hover:text-white cursor-pointer"
                        >
                          -
                        </button>
                        <span className={isLow ? "text-amber-300 font-semibold" : "text-[var(--fg)]"}>
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => adjustQty(item.id, item.quantity + 1)}
                          className="w-5 h-5 rounded bg-[#1B1F28] text-zinc-300 hover:text-white cursor-pointer"
                        >
                          +
                        </button>
                        <span className="text-[10px] text-[var(--mut)]">(min {item.min_stock})</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={
                          item.condition === "excellent" || item.condition === "good"
                            ? "active"
                            : item.condition === "needs_maintenance"
                              ? "pending"
                              : "expired"
                        }
                      />
                      <span className="ml-1.5 text-[11px] text-[var(--mut)] capitalize">
                        {item.condition.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--mut)]">
                      {item.last_maintained_at ? item.last_maintained_at.slice(0, 10) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => markMaintained(item.id)}
                        title="Log Maintenance"
                        className="p-1.5 rounded-md hover:bg-[#1E222D] text-[var(--mut)] hover:text-[var(--acc)] cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => remove(item.id)}
                        title="Delete"
                        className="p-1.5 rounded-md hover:bg-rose-500/15 text-[var(--mut)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Add Gym Equipment" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Equipment Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Concept2 Rower"
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Category</label>
              <input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as EquipmentItem["condition"])}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="needs_maintenance">Needs Maintenance</option>
                <option value="out_of_order">Out of Order</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Quantity</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Minimum Stock Alert</label>
              <input
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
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
              Save Equipment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
