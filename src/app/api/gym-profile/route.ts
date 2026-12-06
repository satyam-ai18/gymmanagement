import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireTenantUser } from "@/lib/auth";

const gymProfileSchema = z.object({
  gym_name: z.string().trim().min(2).max(140),
  city: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  about: z.string().trim().max(1000).optional().default(""),
  facilities: z.array(z.string().trim().max(60)).optional().default([]),
  monthly_price_cents: z.coerce.number().int().min(0).optional().default(149900),
  quarterly_price_cents: z.coerce.number().int().min(0).optional().default(399900),
  yearly_price_cents: z.coerce.number().int().min(0).optional().default(1199900),
  latitude: z.number().finite().nullable().optional(),
  longitude: z.number().finite().nullable().optional(),
});

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;

  const res = await query(
    `SELECT gym_name, city, phone, about, facilities_json,
            monthly_price_cents, quarterly_price_cents, yearly_price_cents,
            latitude, longitude
     FROM gym_settings
     WHERE gym_id = $1
     LIMIT 1`,
    [user.gymId]
  );

  return NextResponse.json({
    profile: res.rows[0] || {
      gym_name: "GymOS Club",
      city: "",
      phone: "",
      about: "",
      facilities_json: [],
      monthly_price_cents: 149900,
      quarterly_price_cents: 399900,
      yearly_price_cents: 1199900,
    },
  });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  if (user.role !== "admin" && user.role !== "gym_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = gymProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid gym profile payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  await query(
    `UPDATE gyms SET name = $1, city = $2 WHERE id = $3`,
    [d.gym_name, d.city, user.gymId]
  );

  const res = await query(
    `INSERT INTO gym_settings (
       gym_id, gym_name, city, phone, about, facilities_json,
       monthly_price_cents, quarterly_price_cents, yearly_price_cents,
       latitude, longitude, updated_at
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, NOW())
     ON CONFLICT (gym_id) DO UPDATE SET
       gym_name = EXCLUDED.gym_name,
       city = EXCLUDED.city,
       phone = EXCLUDED.phone,
       about = EXCLUDED.about,
       facilities_json = EXCLUDED.facilities_json,
       monthly_price_cents = EXCLUDED.monthly_price_cents,
       quarterly_price_cents = EXCLUDED.quarterly_price_cents,
       yearly_price_cents = EXCLUDED.yearly_price_cents,
       latitude = EXCLUDED.latitude,
       longitude = EXCLUDED.longitude,
       updated_at = NOW()
     RETURNING gym_name, city, phone, about, facilities_json,
               monthly_price_cents, quarterly_price_cents, yearly_price_cents,
               latitude, longitude`,
    [
      user.gymId,
      d.gym_name,
      d.city,
      d.phone,
      d.about,
      JSON.stringify(d.facilities),
      d.monthly_price_cents,
      d.quarterly_price_cents,
      d.yearly_price_cents,
      d.latitude ?? null,
      d.longitude ?? null,
    ]
  );

  return NextResponse.json({ profile: res.rows[0] });
}
