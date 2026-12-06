import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const createEquipmentSchema = z.object({
  name: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(64),
  quantity: z.coerce.number().int().min(0).max(10000),
  min_stock: z.coerce.number().int().min(0).max(10000),
  condition: z.enum(["excellent", "good", "needs_maintenance", "out_of_order"]).default("good"),
  notes: z.string().trim().max(500).optional().default(""),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const res = await query(
    `SELECT id, name, category, quantity, min_stock, condition,
            last_maintained_at::text, notes, created_at::text
     FROM equipment WHERE gym_id = $1 ORDER BY id DESC`,
    [user.gymId]
  );
  return NextResponse.json({ equipment: res.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createEquipmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid equipment payload" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const inserted = await query(
    `INSERT INTO equipment (gym_id, name, category, quantity, min_stock, condition, last_maintained_at, notes)
     VALUES ($1, $2, $3, $4, $5, $6, CURRENT_DATE, $7)
     RETURNING id, name, category, quantity, min_stock, condition, last_maintained_at::text, notes`,
    [user.gymId, d.name, d.category, d.quantity, d.min_stock, d.condition, d.notes]
  );
  return NextResponse.json({ item: inserted.rows[0] }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role === "trainer") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid equipment id" }, { status: 400 });
  }

  if (body.markMaintained) {
    const updated = await query(
      `UPDATE equipment SET condition = 'excellent', last_maintained_at = CURRENT_DATE
       WHERE id = $1 AND gym_id = $2 RETURNING *`,
      [id, user.gymId]
    );
    if (updated.rows.length === 0) {
      return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
    }
    return NextResponse.json({ item: updated.rows[0] });
  }

  if (body.quantity !== undefined) {
    const qty = Math.max(0, Number(body.quantity));
    const updated = await query(
      `UPDATE equipment SET quantity = $1 WHERE id = $2 AND gym_id = $3 RETURNING *`,
      [qty, id, user.gymId]
    );
    if (updated.rows.length === 0) {
      return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
    }
    return NextResponse.json({ item: updated.rows[0] });
  }

  return NextResponse.json({ error: "No valid update field provided" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin role required" }, { status: 403 });
  }
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const res = await query("DELETE FROM equipment WHERE id = $1 AND gym_id = $2 RETURNING id", [
    id,
    user.gymId,
  ]);
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Equipment not found" }, { status: 404 });
  }
  return NextResponse.json({ deletedId: id });
}
