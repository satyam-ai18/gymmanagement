import { SignJWT, jwtVerify } from "jose";

function getQrSecret(): Uint8Array {
  const secret =
    process.env.QR_TOKEN_SECRET ||
    process.env.JWT_SECRET ||
    "gymos-super-secret-dev-key-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export interface GateQrPayload {
  gymId: number;
  type: "in" | "out";
  date: string;
  win: number;
}

export function getTodayDateString(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getCurrentWindow(nowMs = Date.now()): number {
  return Math.floor(nowMs / 30_000);
}

export async function signGateQrToken(
  gymId: number,
  type: "in" | "out",
  nowMs = Date.now()
): Promise<string> {
  const date = getTodayDateString(new Date(nowMs));
  const win = getCurrentWindow(nowMs);
  return new SignJWT({
    gym_id: gymId,
    type,
    date,
    win,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("45s")
    .sign(getQrSecret());
}

export async function verifyGateQrToken(
  token: string,
  nowMs = Date.now()
): Promise<GateQrPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getQrSecret());
    const gymId = Number(payload.gym_id);
    const type = payload.type;
    const date = typeof payload.date === "string" ? payload.date : "";
    const win = Number(payload.win);

    if (!Number.isInteger(gymId) || gymId <= 0) return null;
    if (type !== "in" && type !== "out") return null;
    if (date !== getTodayDateString(new Date(nowMs))) return null;
    if (!Number.isInteger(win)) return null;

    // Allow current 30s window (and immediate previous window for scan latency)
    const currentWin = getCurrentWindow(nowMs);
    if (Math.abs(currentWin - win) > 1) return null;

    return { gymId, type, date, win };
  } catch {
    return null;
  }
}

export function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
