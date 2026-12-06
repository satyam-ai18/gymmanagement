import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const createExpenseSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z.enum(["rent", "utilities", "equipment", "salaries", "maintenance", "marketing", "other"]),
  amount_rupees: z.coerce.number().min(0).max(10000000),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().trim().max(500).optional().default(""),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const result = await query(
    `SELECT id, title, category, amount_cents, expense_date::text, notes, created_at::text
     FROM expenses WHERE gym_id = $1 ORDER BY expense_date DESC, id DESC`,
    [user.gymId]
  );
  return NextResponse.json({ expenses: result.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden: Admin or staff role required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid expense" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const amountCents = Math.round(d.amount_rupees * 100);
  const dateStr = d.expense_date || new Date().toISOString().slice(0, 10);
  const inserted = await query(
    `INSERT INTO expenses (gym_id, title, category, amount_cents, expense_date, notes)
     VALUES ($1, $2, $3, $4, $5::date, $6)
     RETURNING id, title, category, amount_cents, expense_date::text, notes, created_at::text`,
    [user.gymId, d.title, d.category, amountCents, dateStr, d.notes]
  );
  return NextResponse.json({ expense: inserted.rows[0] }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin role required" }, { status: 403 });
  }
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const res = await query("DELETE FROM expenses WHERE id = $1 AND gym_id = $2 RETURNING id", [
    id,
    user.gymId,
  ]);
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }
  return NextResponse.json({ deletedId: id });
}
