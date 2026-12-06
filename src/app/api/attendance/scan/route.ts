import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireActiveGymAccount } from "@/lib/auth";
import { distanceMeters, verifyGateQrToken } from "@/lib/qr-token";
import { writeAuditLog } from "@/lib/superadmin-auth";

const scanSchema = z.object({
  token: z.string().min(10),
  lat: z.number().finite().optional(),
  lng: z.number().finite().optional(),
});

export async function POST(request: Request) {
  const { user, error } = await requireActiveGymAccount();
  if (error) return error;

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const userAgent = request.headers.get("user-agent") || "";

  const logScan = async (action: string, details: Record<string, unknown>) => {
    await writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action,
      targetType: "qr_scan",
      targetId: user.gymId,
      details,
      ipAddress: ip,
      userAgent,
    });
  };

  try {
    // Rate limit: max 20 scan attempts per 60s window per user
    const rateId = `scan:${user.id}:${Math.floor(Date.now() / 60_000)}`;
    const rateRes = await query<{ failed_count: number }>(
      `INSERT INTO auth_attempts (identifier, failed_count, updated_at)
       VALUES ($1, 1, NOW())
       ON CONFLICT (identifier) DO UPDATE SET failed_count = auth_attempts.failed_count + 1, updated_at = NOW()
       RETURNING failed_count`,
      [rateId]
    );
    if ((rateRes.rows[0]?.failed_count ?? 0) > 20) {
      await logScan("QR_SCAN_RATE_LIMITED", { role: user.role });
      return NextResponse.json({ error: "Too many scan attempts. Wait a minute." }, { status: 429 });
    }

    const body = await request.json();
    const parsed = scanSchema.safeParse(body);
    if (!parsed.success) {
      await logScan("QR_SCAN_INVALID_PAYLOAD", {});
      return NextResponse.json({ error: "Invalid QR scan payload" }, { status: 400 });
    }

    const qr = await verifyGateQrToken(parsed.data.token);
    if (!qr) {
      await logScan("QR_SCAN_EXPIRED_OR_INVALID", {});
      return NextResponse.json({ error: "QR code expired or invalid. Scan again." }, { status: 401 });
    }

    if (qr.gymId !== user.gymId) {
      await logScan("QR_SCAN_CROSS_GYM_REJECTED", { tokenGymId: qr.gymId, userGymId: user.gymId });
      return NextResponse.json({ error: "This QR belongs to a different gym." }, { status: 403 });
    }

    // Geofence check (100m) if gym lat/lng are configured
    const geoRes = await query<{ latitude: number | null; longitude: number | null }>(
      "SELECT latitude, longitude FROM gym_settings WHERE gym_id = $1 LIMIT 1",
      [user.gymId]
    );
    const gymGeo = geoRes.rows[0];
    if (gymGeo?.latitude != null && gymGeo?.longitude != null) {
      if (parsed.data.lat === undefined || parsed.data.lng === undefined) {
        await logScan("QR_SCAN_LOCATION_REQUIRED", { type: qr.type });
        return NextResponse.json(
          {
            code: "too_far",
            title: "Too far from the gym",
            error: "Open this page again when you are at the gate.",
          },
          { status: 403 }
        );
      }
      const dist = distanceMeters(
        gymGeo.latitude,
        gymGeo.longitude,
        parsed.data.lat,
        parsed.data.lng
      );
      if (dist > 100) {
        await logScan("QR_SCAN_OUTSIDE_GEOFENCE", { distanceMeters: Math.round(dist) });
        return NextResponse.json(
          {
            code: "too_far",
            title: "Too far from the gym",
            error: "Open this page again when you are at the gate.",
          },
          { status: 403 }
        );
      }
    }

    // Trainers & staff log to staff_attendance
    if (user.role === "trainer" || user.role === "staff") {
      if (qr.type === "in") {
        const openRow = await query<{ id: number }>(
          `SELECT id FROM staff_attendance
           WHERE gym_id = $1 AND user_id = $2 AND check_out_at IS NULL
           LIMIT 1`,
          [user.gymId, user.id]
        );
        if (openRow.rows.length > 0) {
          await logScan("STAFF_QR_ALREADY_INSIDE", { role: user.role });
          return NextResponse.json(
            { error: "Already inside. Scan EXIT QR when you leave." },
            { status: 409 }
          );
        }
        await query(
          `INSERT INTO staff_attendance (gym_id, user_id, role, method)
           VALUES ($1, $2, $3, 'qr')`,
          [user.gymId, user.id, user.role]
        );
        await logScan("STAFF_QR_CHECK_IN", { role: user.role });
        return NextResponse.json({
          ok: true,
          action: "in",
          name: user.name,
          role: user.role,
          timestamp: new Date().toISOString(),
        });
      }

      const closed = await query<{ id: number }>(
        `UPDATE staff_attendance SET check_out_at = NOW()
         WHERE id = (
           SELECT id FROM staff_attendance
           WHERE gym_id = $1 AND user_id = $2 AND check_out_at IS NULL
           ORDER BY check_in_at DESC LIMIT 1
         )
         RETURNING id`,
        [user.gymId, user.id]
      );
      if (closed.rows.length === 0) {
        await logScan("STAFF_QR_NOT_CHECKED_IN", { role: user.role });
        return NextResponse.json(
          { error: "Not checked in. Scan ENTRY QR first." },
          { status: 404 }
        );
      }
      await logScan("STAFF_QR_CHECK_OUT", { role: user.role });
      return NextResponse.json({
        ok: true,
        action: "out",
        name: user.name,
        role: user.role,
        timestamp: new Date().toISOString(),
      });
    }

    // Member flow
    if (user.role !== "member" || !user.memberId) {
      await logScan("QR_SCAN_NO_MEMBER_LINK", { role: user.role });
      return NextResponse.json(
        { error: "Only member, trainer, or staff accounts can scan gate QR." },
        { status: 403 }
      );
    }

    const memberRes = await query<{
      id: number;
      full_name: string;
      status: string;
      expiry_date: string;
    }>(
      `SELECT id, full_name, status, expiry_date::text
       FROM members
       WHERE id = $1 AND gym_id = $2
       LIMIT 1`,
      [user.memberId, user.gymId]
    );
    const member = memberRes.rows[0];
    if (!member) {
      await logScan("QR_SCAN_MEMBER_NOT_FOUND", { memberId: user.memberId });
      return NextResponse.json({ error: "Member profile not found" }, { status: 404 });
    }

    const isPlanActive =
      member.status === "active" && member.expiry_date >= new Date().toISOString().slice(0, 10);
    if (!isPlanActive) {
      await logScan("QR_SCAN_PLAN_INACTIVE", { memberId: member.id, status: member.status });
      return NextResponse.json(
        {
          code: "plan_expired",
          title: "Plan expired",
          error: "Please renew at the front desk to enter.",
        },
        { status: 403 }
      );
    }

    if (qr.type === "in") {
      const openVisit = await query<{ id: number }>(
        `SELECT id FROM attendance_logs
         WHERE gym_id = $1 AND member_id = $2 AND check_out_at IS NULL
         LIMIT 1`,
        [user.gymId, member.id]
      );
      if (openVisit.rows.length > 0) {
        await logScan("MEMBER_QR_ALREADY_INSIDE", { memberId: member.id });
        return NextResponse.json(
          {
            code: "already_inside",
            title: "Already inside",
            error: "Scan the EXIT QR when you leave.",
          },
          { status: 409 }
        );
      }

      // 1 entry per day per member by default
      const todayEntry = await query<{ id: number }>(
        `SELECT id FROM attendance_logs
         WHERE gym_id = $1 AND member_id = $2 AND DATE(check_in_at) = CURRENT_DATE
         LIMIT 1`,
        [user.gymId, member.id]
      );
      if (todayEntry.rows.length > 0) {
        await logScan("MEMBER_QR_DAILY_LIMIT", { memberId: member.id });
        return NextResponse.json(
          { error: "Daily entry limit reached (1 entry per day)." },
          { status: 409 }
        );
      }

      await query(
        `INSERT INTO attendance_logs (gym_id, member_id, method) VALUES ($1, $2, 'qr')`,
        [user.gymId, member.id]
      );
      await logScan("MEMBER_QR_CHECK_IN", { memberId: member.id });
      return NextResponse.json(
        {
          ok: true,
          action: "in",
          name: member.full_name,
          timestamp: new Date().toISOString(),
        },
        { status: 201 }
      );
    }

    // EXIT
    const closedVisit = await query<{ id: number }>(
      `UPDATE attendance_logs SET check_out_at = NOW()
       WHERE id = (
         SELECT id FROM attendance_logs
         WHERE gym_id = $1 AND member_id = $2 AND check_out_at IS NULL
         ORDER BY check_in_at DESC LIMIT 1
       ) AND gym_id = $1
       RETURNING id`,
      [user.gymId, member.id]
    );
    if (closedVisit.rows.length === 0) {
      await logScan("MEMBER_QR_NOT_CHECKED_IN", { memberId: member.id });
      return NextResponse.json(
        { error: "Not checked in. Scan ENTRY QR first." },
        { status: 404 }
      );
    }

    await logScan("MEMBER_QR_CHECK_OUT", { memberId: member.id });
    return NextResponse.json({
      ok: true,
      action: "out",
      name: member.full_name,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("POST /api/attendance/scan error:", err);
    return NextResponse.json({ error: "Scan failed" }, { status: 500 });
  }
}
