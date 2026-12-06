import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { z } from "zod";

const updateSettingsSchema = z.object({
  gym_name: z.string().trim().min(2).max(140),
  support_email: z.string().trim().email().max(160),
  support_phone: z.string().trim().min(5).max(32),
  address: z.string().trim().min(2).max(300),
  operating_hours: z.string().trim().min(2).max(100),
  currency: z.string().trim().min(2).max(16),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  await query(
    `INSERT INTO gym_settings (gym_id) VALUES ($1) ON CONFLICT (gym_id) DO NOTHING`,
    [user.gymId]
  );

  const res = await query("SELECT * FROM gym_settings WHERE gym_id = $1 LIMIT 1", [user.gymId]);
  return NextResponse.json({ settings: res.rows[0] || null });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Admin role required to update settings" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const res = await query(
    `INSERT INTO gym_settings (gym_id, gym_name, support_email, support_phone, address, operating_hours, currency)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (gym_id) DO UPDATE SET
       gym_name = EXCLUDED.gym_name,
       support_email = EXCLUDED.support_email,
       support_phone = EXCLUDED.support_phone,
       address = EXCLUDED.address,
       operating_hours = EXCLUDED.operating_hours,
       currency = EXCLUDED.currency,
       updated_at = NOW()
     RETURNING *`,
    [user.gymId, d.gym_name, d.support_email, d.support_phone, d.address, d.operating_hours, d.currency]
  );
  return NextResponse.json({ settings: res.rows[0] });
}
