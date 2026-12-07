import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { describe, it, expect, beforeAll } from "vitest";
import { ensureDbReady, query, resetDbForTests } from "@/lib/db";
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from "@/lib/auth";
import { createMemberSchema, loginSchema } from "@/lib/validators";
import { dispatchGymNotification, sanitizeTargetUrl, syncScheduledReminders } from "@/lib/notifications";

describe("GymOS Core Modules", () => {
  beforeAll(async () => {
    resetDbForTests();
    await ensureDbReady();
  });

  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("StrongPass@123");
    expect(await verifyPassword("StrongPass@123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      id: 1,
      name: "Admin",
      email: "admin@gymos.local",
      role: "admin",
      gymId: 1,
    });
    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.email).toBe("admin@gymos.local");
    expect(verified?.role).toBe("admin");
    expect(verified?.gymId).toBe(1);
  });

  it("validates login and member creation inputs", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "123" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "admin@gymos.local", password: "Admin@123" }).success).toBe(true);

    const validMember = createMemberSchema.safeParse({
      full_name: "Test Athlete",
      email: "athlete@gmail.com",
      phone: "9876543210",
      plan_id: 1,
    });
    expect(validMember.success).toBe(true);

    // Reject digits in name, >10 digit mobile, and non-@gmail.com email
    expect(
      createMemberSchema.safeParse({
        full_name: "Test 123",
        email: "athlete@gmail.com",
        phone: "9876543210",
        plan_id: 1,
      }).success
    ).toBe(false);
    expect(
      createMemberSchema.safeParse({
        full_name: "Test Athlete",
        email: "athlete@gmail.com",
        phone: "98765432101",
        plan_id: 1,
      }).success
    ).toBe(false);
    expect(
      createMemberSchema.safeParse({
        full_name: "Test Athlete",
        email: "athlete@example.com",
        phone: "9876543210",
        plan_id: 1,
      }).success
    ).toBe(false);
  });

  it("seeds PostgreSQL schema with admin, plans, and members", async () => {
    const plans = await query<{ count: string }>("SELECT COUNT(*)::text AS count FROM membership_plans");
    const members = await query<{ count: string }>("SELECT COUNT(*)::text AS count FROM members");
    expect(Number(plans.rows[0].count)).toBeGreaterThanOrEqual(4);
    expect(Number(members.rows[0].count)).toBeGreaterThanOrEqual(6);
  });

  it("enforces multi-tenant notification isolation, dedupe keys, multi-device, and safe URLs", async () => {
    expect(sanitizeTargetUrl("https://evil.example")).toBe("/dashboard/notifications");
    expect(sanitizeTargetUrl("//evil.example")).toBe("/dashboard/notifications");
    expect(sanitizeTargetUrl("/dashboard/members/1")).toBe("/dashboard/members/1");

    const gymB = await query<{ id: number }>(
      "INSERT INTO gyms (slug, name, status) VALUES ('gym-b-test', 'Gym B Test', 'active') RETURNING id"
    );
    const gymBId = gymB.rows[0].id;
    const userB = await query<{ id: number }>(
      "INSERT INTO users (name, email, password_hash, role, gym_id) VALUES ('Owner B', 'ownerb@test.local', 'hash', 'admin', $1) RETURNING id",
      [gymBId]
    );
    const userBId = userB.rows[0].id;

    // Two devices for one user
    await query(
      `INSERT INTO push_subscriptions (user_id, gym_id, endpoint, p256dh, auth, device_label)
       VALUES ($1, $2, 'https://push.example/dev1', 'p256dh_key_12345', 'auth_12345', 'Chrome Windows'),
              ($1, $2, 'https://push.example/dev2', 'p256dh_key_67890', 'auth_67890', 'Android Chrome')`,
      [userBId, gymBId]
    );
    const subs = await query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM push_subscriptions WHERE user_id = $1 AND gym_id = $2",
      [userBId, gymBId]
    );
    expect(Number(subs.rows[0].count)).toBe(2);

    // Dedupe within Gym B, allow same dedupeKey in Gym 1
    const first = await dispatchGymNotification({
      gymId: gymBId,
      type: "expiry",
      title: "Gym B Expiry",
      message: "Expiring soon",
      targetUrl: "/dashboard/members/1",
      dedupeKey: "expiry:test:1",
    });
    const duplicate = await dispatchGymNotification({
      gymId: gymBId,
      type: "expiry",
      title: "Gym B Expiry",
      message: "Expiring soon",
      targetUrl: "/dashboard/members/1",
      dedupeKey: "expiry:test:1",
    });
    const gymA = await dispatchGymNotification({
      gymId: 1,
      type: "expiry",
      title: "Gym A Expiry",
      message: "Expiring soon",
      dedupeKey: "expiry:test:1",
    });

    expect(first.deduplicated).toBe(false);
    expect(duplicate.deduplicated).toBe(true);
    expect(gymA.deduplicated).toBe(false);

    const gymBNotifs = await query<{ title: string }>(
      "SELECT title FROM notifications WHERE gym_id = $1",
      [gymBId]
    );
    expect(gymBNotifs.rows.map((r) => r.title)).toEqual(["Gym B Expiry"]);
  });

  it("enforces DB composite FKs and strict two-gym isolation on business tables", async () => {
    const gym1 = (await query<{ id: number }>("SELECT id FROM gyms ORDER BY id ASC LIMIT 1")).rows[0].id;
    const gymC = (
      await query<{ id: number }>(
        "INSERT INTO gyms (slug, name, status) VALUES ('gym-c-iso', 'Gym C Iso', 'active') RETURNING id"
      )
    ).rows[0].id;

    // Create Gym C plan & member
    const planC = (
      await query<{ id: number }>(
        "INSERT INTO membership_plans (gym_id, name, duration_days, price_cents) VALUES ($1, 'Monthly Basic', 30, 150000) RETURNING id",
        [gymC]
      )
    ).rows[0].id;
    const memberC = (
      await query<{ id: number }>(
        "INSERT INTO members (gym_id, member_code, full_name, email, phone, plan_id, expiry_date) VALUES ($1, 'GYM-1001', 'Gym C Member', 'c@test.local', '9999999999', $2, CURRENT_DATE + 5) RETURNING id",
        [gymC, planC]
      )
    ).rows[0].id;

    // Cross-gym FK: inserting payment in Gym 1 referencing Gym C's member MUST fail
    await expect(
      query(
        "INSERT INTO payments (gym_id, member_id, plan_id, amount_cents, reference_code) VALUES ($1, $2, $3, 1000, 'CROSS-1')",
        [gym1, memberC, planC]
      )
    ).rejects.toThrow();

    // Cross-gym assignment: assigning Gym C's plan to a Gym 1 member MUST fail
    const member1 = (await query<{ id: number }>("SELECT id FROM members WHERE gym_id = $1 LIMIT 1", [gym1])).rows[0].id;
    await expect(
      query("UPDATE members SET plan_id = $1 WHERE id = $2 AND gym_id = $3", [planC, member1, gym1])
    ).rejects.toThrow();

    // Scheduled reminders for Gym C only generate Gym C alerts
    const syncC = await syncScheduledReminders(gymC);
    expect(syncC.created).toBeGreaterThanOrEqual(1);
    const gym1Notifs = await query<{ message: string }>(
      "SELECT message FROM notifications WHERE gym_id = $1 AND message LIKE '%Gym C%'",
      [gym1]
    );
    expect(gym1Notifs.rows.length).toBe(0);
  });

  it("initializes cleanly on a fresh database using schema.sql", async () => {
    const sql = fs.readFileSync(path.join(process.cwd(), "schema.sql"), "utf8");
    const freshDb = new PGlite();
    await freshDb.exec(sql);
    const tables = await freshDb.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );
    expect(tables.rows.length).toBe(21);
    await freshDb.close();
  });
});
