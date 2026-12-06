import { NextResponse } from "next/server";
import { requireTenantUser } from "@/lib/auth";

export async function GET() {
  const { user, error } = await requireTenantUser();
  if (error) return error;
  return NextResponse.json({ user });
}
