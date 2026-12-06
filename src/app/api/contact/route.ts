import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  phone: z.string().trim().min(6, "Please enter a valid phone number").max(40),
  message: z.string().trim().max(2000).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please add your name and phone." },
        { status: 400 }
      );
    }

    await query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        phone VARCHAR(40) NOT NULL,
        message TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const inserted = await query<{ id: number }>(
      `INSERT INTO contact_messages (name, phone, message)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [parsed.data.name, parsed.data.phone, parsed.data.message]
    );

    return NextResponse.json(
      {
        ok: true,
        id: inserted.rows[0].id,
        message: "Thanks! We received your message and will call you back soon.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/contact error:", error);
    return NextResponse.json({ error: "Could not send message right now." }, { status: 500 });
  }
}
