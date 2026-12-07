import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { humanNameSchema, mobileSchema, optionalGmailSchema } from "@/lib/validators";
import { z } from "zod";

const createEnquirySchema = z.object({
  full_name: humanNameSchema("Full name", 60),
  phone: mobileSchema,
  email: optionalGmailSchema,
  source: z.string().trim().min(2).max(40).default("Walk-in"),
  interest: z.string().trim().min(2).max(60).default("Monthly Membership"),
  notes: z.string().trim().max(200).optional().default(""),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const result = await query("SELECT * FROM enquiries WHERE gym_id = $1 ORDER BY id DESC", [
    user.gymId,
  ]);
  return NextResponse.json({ enquiries: result.rows });
}

export async function POST(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  const parsed = createEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid enquiry" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const inserted = await query(
    `INSERT INTO enquiries (gym_id, full_name, phone, email, source, interest, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [user.gymId, d.full_name, d.phone, d.email, d.source, d.interest, d.notes]
  );
  return NextResponse.json({ enquiry: inserted.rows[0] }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const body = await request.json();
  const id = Number(body.id);
  const status = body.status;
  if (!Number.isInteger(id) || !["new", "contacted", "trial", "converted", "lost"].includes(status)) {
    return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
  }
  const updated = await query(
    "UPDATE enquiries SET status = $1 WHERE id = $2 AND gym_id = $3 RETURNING *",
    [status, id, user.gymId]
  );
  if (updated.rows.length === 0) {
    return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
  }
  return NextResponse.json({ enquiry: updated.rows[0] });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const res = await query("DELETE FROM enquiries WHERE id = $1 AND gym_id = $2 RETURNING id", [
    id,
    user.gymId,
  ]);
  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
  }
  return NextResponse.json({ deletedId: id });
}
