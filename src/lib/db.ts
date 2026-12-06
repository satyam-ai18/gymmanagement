import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

interface DbAdapter {
  query: <T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ) => Promise<QueryResult<T>>;
  exec: (sql: string) => Promise<void>;
}

declare global {
  var __gymosAdapter: DbAdapter | undefined;
  var __gymosInitPromise: Promise<void> | undefined;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff', 'trainer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS membership_plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  description TEXT NOT NULL DEFAULT '',
  features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  member_code VARCHAR(32) UNIQUE NOT NULL,
  full_name VARCHAR(140) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(32) NOT NULL,
  gender VARCHAR(24) NOT NULL DEFAULT 'other',
  emergency_contact VARCHAR(160) NOT NULL DEFAULT '',
  plan_id INTEGER REFERENCES membership_plans(id) ON DELETE SET NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'frozen', 'pending')),
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_id INTEGER REFERENCES membership_plans(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  payment_method VARCHAR(32) NOT NULL DEFAULT 'upi' CHECK (payment_method IN ('cash', 'card', 'upi', 'bank_transfer')),
  status VARCHAR(24) NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'refunded', 'cancelled')),
  reference_code VARCHAR(64) NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  check_out_at TIMESTAMPTZ,
  method VARCHAR(32) NOT NULL DEFAULT 'desk' CHECK (method IN ('desk', 'qr', 'manual'))
);

CREATE TABLE IF NOT EXISTS trainers (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(140) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(32) NOT NULL,
  specialty VARCHAR(120) NOT NULL DEFAULT 'Strength & Conditioning',
  shift VARCHAR(64) NOT NULL DEFAULT 'Morning (6 AM - 2 PM)',
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on_leave', 'inactive')),
  active_clients INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workout_plans (
  id SERIAL PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  goal VARCHAR(80) NOT NULL DEFAULT 'Hypertrophy',
  level VARCHAR(32) NOT NULL DEFAULT 'intermediate' CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  days_per_week INTEGER NOT NULL DEFAULT 4 CHECK (days_per_week BETWEEN 1 AND 7),
  exercises_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diet_plans (
  id SERIAL PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  goal VARCHAR(80) NOT NULL DEFAULT 'Lean Muscle',
  daily_calories INTEGER NOT NULL DEFAULT 2200 CHECK (daily_calories > 0),
  protein_grams INTEGER NOT NULL DEFAULT 150,
  carbs_grams INTEGER NOT NULL DEFAULT 220,
  fat_grams INTEGER NOT NULL DEFAULT 65,
  meals_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(140) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(160) NOT NULL DEFAULT '',
  source VARCHAR(64) NOT NULL DEFAULT 'Walk-in',
  interest VARCHAR(120) NOT NULL DEFAULT 'Monthly Membership',
  status VARCHAR(24) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'trial', 'converted', 'lost')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(48) NOT NULL DEFAULT 'utilities' CHECK (category IN ('rent', 'utilities', 'equipment', 'salaries', 'maintenance', 'marketing', 'other')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gym_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  gym_name VARCHAR(140) NOT NULL DEFAULT 'GymOS Flagship Club',
  support_email VARCHAR(160) NOT NULL DEFAULT 'support@gymos.local',
  support_phone VARCHAR(32) NOT NULL DEFAULT '+91 98000 00000',
  address TEXT NOT NULL DEFAULT 'Sector 18, Gurugram, Haryana',
  operating_hours VARCHAR(100) NOT NULL DEFAULT '05:30 AM - 10:30 PM',
  currency VARCHAR(16) NOT NULL DEFAULT 'INR',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS membership_history (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_name VARCHAR(100) NOT NULL,
  event_type VARCHAR(32) NOT NULL CHECK (event_type IN ('enrolled', 'renewed', 'frozen', 'activated', 'expired')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workout_logs (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  workout_plan_id INTEGER REFERENCES workout_plans(id) ON DELETE SET NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  notes TEXT NOT NULL DEFAULT '',
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nutrition_logs (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  diet_plan_id INTEGER REFERENCES diet_plans(id) ON DELETE SET NULL,
  calories_consumed INTEGER NOT NULL DEFAULT 2000,
  protein_grams INTEGER NOT NULL DEFAULT 140,
  notes TEXT NOT NULL DEFAULT '',
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment (
  id SERIAL PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'Strength',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  min_stock INTEGER NOT NULL DEFAULT 1 CHECK (min_stock >= 0),
  condition VARCHAR(32) NOT NULL DEFAULT 'good' CHECK (condition IN ('excellent', 'good', 'needs_maintenance', 'out_of_order')),
  last_maintained_at DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  type VARCHAR(32) NOT NULL DEFAULT 'announcement' CHECK (type IN ('expiry', 'payment_due', 'renewal', 'announcement', 'equipment')),
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_members_expiry ON members(expiry_date);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at);
CREATE INDEX IF NOT EXISTS idx_attendance_member ON attendance_logs(member_id, check_in_at);
`;

function createAdapter(): DbAdapter {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl && (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://"))) {
    const pool = new Pool({ connectionString: dbUrl });
    return {
      query: async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => {
        const res = await pool.query(sql, params);
        return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
      },
      exec: async (sql: string) => {
        await pool.query(sql);
      },
    };
  }

  const isTest = Boolean(process.env.VITEST);
  let pglite: PGlite;
  if (isTest) {
    pglite = new PGlite();
  } else {
    const dataDir = path.join(process.cwd(), "data", "pgdata");
    fs.mkdirSync(dataDir, { recursive: true });
    pglite = new PGlite(dataDir);
  }

  return {
    query: async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => {
      const res = await pglite.query<T>(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    },
    exec: async (sql: string) => {
      await pglite.exec(sql);
    },
  };
}

function getAdapter(): DbAdapter {
  if (!globalThis.__gymosAdapter) {
    globalThis.__gymosAdapter = createAdapter();
  }
  return globalThis.__gymosAdapter;
}

async function seedInitialData(adapter: DbAdapter): Promise<void> {
  const gymRow = await adapter.query<{ id: number }>("SELECT id FROM gyms ORDER BY id ASC LIMIT 1");
  const defaultGymId = gymRow.rows[0]?.id ?? 1;

  const existingUsers = await adapter.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM users");
  if (Number(existingUsers.rows[0]?.count ?? 0) === 0) {
    const adminHash = await bcrypt.hash("Admin@123", 10);
    await adapter.query(
      "INSERT INTO users (name, email, password_hash, role, gym_id) VALUES ($1, $2, $3, $4, $5)",
      ["Aarya Admin", "admin@gymos.local", adminHash, "admin", defaultGymId]
    );
  }

  const shouldSeedDemo =
    Boolean(process.env.VITEST) || process.env.SEED_DEMO_DATA === "true";

  if (!shouldSeedDemo) {
    await adapter.query(
      `INSERT INTO gym_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`
    );
    return;
  }

  const existingPlans = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM membership_plans"
  );
  if (Number(existingPlans.rows[0]?.count ?? 0) === 0) {
    const plans = [
      {
        name: "Monthly Basic",
        duration_days: 30,
        price_cents: 149900,
        description: "Full gym floor access, cardio zone, and locker room.",
        features: ["Gym Floor Access", "Cardio Zone", "Locker Access"],
      },
      {
        name: "Quarterly Pro",
        duration_days: 90,
        price_cents: 399900,
        description: "Includes group classes, body composition scan, and 2 PT sessions.",
        features: ["All Basic Features", "Group Classes", "2 PT Sessions", "InBody Scan"],
      },
      {
        name: "Half-Year Athlete",
        duration_days: 180,
        price_cents: 749900,
        description: "Dedicated nutrition plan, unlimited classes, and sauna access.",
        features: ["Unlimited Classes", "Nutrition Plan", "Sauna & Steam", "4 PT Sessions"],
      },
      {
        name: "Annual Elite",
        duration_days: 365,
        price_cents: 1299900,
        description: "VIP all-access membership with freeze protection and priority coaching.",
        features: ["VIP All-Access", "Freeze Protection", "Monthly PT Check-in", "Guest Passes"],
      },
    ];

    for (const p of plans) {
      await adapter.query(
        `INSERT INTO membership_plans (gym_id, name, duration_days, price_cents, description, features_json)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [defaultGymId, p.name, p.duration_days, p.price_cents, p.description, JSON.stringify(p.features)]
      );
    }
  }

  const existingMembers = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM members"
  );
  if (Number(existingMembers.rows[0]?.count ?? 0) === 0) {
    const planRows = await adapter.query<{ id: number; name: string; price_cents: number }>(
      "SELECT id, name, price_cents FROM membership_plans ORDER BY id ASC"
    );
    const planMap = new Map(planRows.rows.map((r) => [r.name, r]));

    const today = new Date();
    const isoOffset = (days: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return d.toISOString().slice(0, 10);
    };

    const seedMembers = [
      {
        code: "GYM-1001",
        name: "Rohan Sharma",
        email: "rohan.sharma@example.com",
        phone: "+91 98765 43210",
        gender: "male",
        plan: "Annual Elite",
        status: "active",
        joinOffset: -60,
        expiryOffset: 305,
        notes: "Morning strength batch",
      },
      {
        code: "GYM-1002",
        name: "Priya Verma",
        email: "priya.verma@example.com",
        phone: "+91 98111 22334",
        gender: "female",
        plan: "Quarterly Pro",
        status: "active",
        joinOffset: -85,
        expiryOffset: 5,
        notes: "Renewal reminder due this week",
      },
      {
        code: "GYM-1003",
        name: "Vikram Patel",
        email: "vikram.patel@example.com",
        phone: "+91 99220 11223",
        gender: "male",
        plan: "Monthly Basic",
        status: "active",
        joinOffset: -27,
        expiryOffset: 3,
        notes: "Interested in upgrading to Quarterly Pro",
      },
      {
        code: "GYM-1004",
        name: "Ananya Singh",
        email: "ananya.singh@example.com",
        phone: "+91 97654 88990",
        gender: "female",
        plan: "Half-Year Athlete",
        status: "frozen",
        joinOffset: -90,
        expiryOffset: 90,
        notes: "Travelling for 2 weeks",
      },
      {
        code: "GYM-1005",
        name: "Kabir Mehta",
        email: "kabir.mehta@example.com",
        phone: "+91 98333 44556",
        gender: "male",
        plan: "Monthly Basic",
        status: "expired",
        joinOffset: -38,
        expiryOffset: -8,
        notes: "Follow up for renewal",
      },
      {
        code: "GYM-1006",
        name: "Neha Kapoor",
        email: "neha.kapoor@example.com",
        phone: "+91 98444 55667",
        gender: "female",
        plan: "Quarterly Pro",
        status: "active",
        joinOffset: -12,
        expiryOffset: 78,
        notes: "Evening HIIT + Pilates",
      },
    ];

    for (let i = 0; i < seedMembers.length; i++) {
      const m = seedMembers[i];
      const plan = planMap.get(m.plan);
      const inserted = await adapter.query<{ id: number }>(
        `INSERT INTO members (gym_id, member_code, full_name, email, phone, gender, plan_id, status, join_date, expiry_date, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::date, $10::date, $11)
         RETURNING id`,
        [
          defaultGymId,
          m.code,
          m.name,
          m.email,
          m.phone,
          m.gender,
          plan?.id ?? null,
          m.status,
          isoOffset(m.joinOffset),
          isoOffset(m.expiryOffset),
          m.notes,
        ]
      );

      const memberId = inserted.rows[0].id;
      if (plan) {
        await adapter.query(
          `INSERT INTO payments (gym_id, member_id, plan_id, amount_cents, payment_method, status, reference_code)
           VALUES ($1, $2, $3, $4, $5, 'paid', $6)`,
          [defaultGymId, memberId, plan.id, plan.price_cents, i % 2 === 0 ? "upi" : "card", `TXN-${1001 + i}`]
        );
      }

      if (m.status === "active" && i < 3) {
        await adapter.query(
          `INSERT INTO attendance_logs (gym_id, member_id, method) VALUES ($1, $2, $3)`,
          [defaultGymId, memberId, i === 0 ? "qr" : "desk"]
        );
      }
    }
  }

  // Seed extended SaaS modules idempotently
  const existingTrainers = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM trainers"
  );
  if (Number(existingTrainers.rows[0]?.count ?? 0) === 0) {
    await adapter.query(
      `INSERT INTO trainers (gym_id, full_name, email, phone, specialty, shift, status, active_clients) VALUES
       ($1, 'Arjun Malhotra', 'arjun.trainer@gymos.local', '+91 98100 11221', 'Strength & Powerlifting', 'Morning (6 AM - 2 PM)', 'active', 14),
       ($1, 'Meera Nair', 'meera.trainer@gymos.local', '+91 98100 33442', 'HIIT, Mobility & Pilates', 'Evening (2 PM - 10 PM)', 'active', 18),
       ($1, 'Siddharth Rao', 'sid.trainer@gymos.local', '+91 98100 55663', 'Body Recomposition', 'Split Shift', 'on_leave', 9)`,
      [defaultGymId]
    );
  }

  const existingWorkouts = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM workout_plans"
  );
  if (Number(existingWorkouts.rows[0]?.count ?? 0) === 0) {
    await adapter.query(
      `INSERT INTO workout_plans (gym_id, title, goal, level, days_per_week, exercises_summary) VALUES
       ($1, 'Upper / Lower Strength Split', 'Strength & Hypertrophy', 'intermediate', 4, 'Barbell Squat, Bench Press, RDL, Overhead Press, Weighted Pull-ups'),
       ($1, 'Foundation Full Body', 'General Fitness', 'beginner', 3, 'Goblet Squat, Dumbbell Press, Lat Pulldown, Plank, Farmer Carry'),
       ($1, 'Athletic Conditioning 5x', 'Fat Loss & Endurance', 'advanced', 5, 'Kettlebell Swings, Sled Push, Box Jumps, Battle Ropes, Rowing Intervals')`,
      [defaultGymId]
    );
  }

  const existingDiets = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM diet_plans"
  );
  if (Number(existingDiets.rows[0]?.count ?? 0) === 0) {
    await adapter.query(
      `INSERT INTO diet_plans (gym_id, title, goal, daily_calories, protein_grams, carbs_grams, fat_grams, meals_summary) VALUES
       ($1, 'Lean Recomp 2200', 'Fat Loss & Muscle Retention', 2200, 165, 210, 65, 'Oats + Whey, Grilled Paneer/Chicken Bowl, Greek Yogurt, Dal + Quinoa'),
       ($1, 'Clean Bulk 2900', 'Muscle Gain', 2900, 185, 360, 80, 'Eggs & Toast, Rice + Chicken/Tofu, Banana Peanut Shake, Salmon/Soya Dinner')`,
      [defaultGymId]
    );
  }

  const existingEnquiries = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM enquiries"
  );
  if (Number(existingEnquiries.rows[0]?.count ?? 0) === 0) {
    await adapter.query(
      `INSERT INTO enquiries (gym_id, full_name, phone, email, source, interest, status, notes) VALUES
       ($1, 'Karan Johar', '+91 98201 44551', 'karan.j@example.com', 'Instagram', 'Quarterly Pro', 'trial', 'Booked trial session for tomorrow 7 AM'),
       ($1, 'Sneha Kulkarni', '+91 98201 77882', 'sneha.k@example.com', 'Walk-in', 'Annual Elite', 'contacted', 'Asked for corporate discount'),
       ($1, 'Devansh Joshi', '+91 98201 99003', 'devansh@example.com', 'Referral', 'Monthly Basic', 'new', 'Referred by Rohan Sharma')`,
      [defaultGymId]
    );
  }

  const existingExpenses = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM expenses"
  );
  if (Number(existingExpenses.rows[0]?.count ?? 0) === 0) {
    await adapter.query(
      `INSERT INTO expenses (gym_id, title, category, amount_cents, notes) VALUES
       ($1, 'Club Facility Lease', 'rent', 8500000, 'Monthly commercial space rent'),
       ($1, 'Electricity & HVAC', 'utilities', 1850000, '3-phase commercial power bill'),
       ($1, 'Cable Machine Servicing', 'maintenance', 450000, 'Quarterly pulley and cable inspection')`,
      [defaultGymId]
    );
  }

  await adapter.query(
    `INSERT INTO gym_settings (gym_id) VALUES ($1) ON CONFLICT (gym_id) DO NOTHING`,
    [defaultGymId]
  );

  const existingEquipment = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM equipment"
  );
  if (Number(existingEquipment.rows[0]?.count ?? 0) === 0 && shouldSeedDemo) {
    await adapter.query(
      `INSERT INTO equipment (gym_id, name, category, quantity, min_stock, condition, last_maintained_at, notes) VALUES
       ($1, 'Olympic Barbell 20kg', 'Strength', 6, 4, 'excellent', CURRENT_DATE - INTERVAL '14 days', 'Standard IPF knurling'),
       ($1, 'Hex Dumbbell Set (5-40kg)', 'Free Weights', 2, 2, 'good', CURRENT_DATE - INTERVAL '30 days', 'Complete rack pairs'),
       ($1, 'Commercial Treadmill T900', 'Cardio', 4, 3, 'needs_maintenance', CURRENT_DATE - INTERVAL '95 days', 'Belt lubrication due on Unit #3'),
       ($1, 'Resistance Bands Pack', 'Mobility', 3, 5, 'good', CURRENT_DATE - INTERVAL '10 days', 'Low stock: reorder 5 sets')`,
      [defaultGymId]
    );
  }

  const existingNotifs = await adapter.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM notifications"
  );
  if (Number(existingNotifs.rows[0]?.count ?? 0) === 0 && shouldSeedDemo) {
    await adapter.query(
      `INSERT INTO notifications (gym_id, type, title, message) VALUES
       ($1, 'announcement', 'Morning Batch Schedule Update', 'Strength & Conditioning batch starts at 5:45 AM from Monday.'),
       ($1, 'equipment', 'Treadmill Maintenance Due', 'Commercial Treadmill T900 Unit #3 is due for belt lubrication.')`,
      [defaultGymId]
    );
  }
}

export async function ensureDbReady(): Promise<DbAdapter> {
  const adapter = getAdapter();
  if (!globalThis.__gymosInitPromise) {
    globalThis.__gymosInitPromise = (async () => {
      await adapter.exec(SCHEMA_SQL);
      // Safe non-destructive column additions for existing databases
      await adapter.exec(`
        ALTER TABLE members ADD COLUMN IF NOT EXISTS trainer_id INTEGER;
        ALTER TABLE members ADD COLUMN IF NOT EXISTS workout_plan_id INTEGER;
        ALTER TABLE members ADD COLUMN IF NOT EXISTS diet_plan_id INTEGER;
        ALTER TABLE trainers ADD COLUMN IF NOT EXISTS rating NUMERIC(3,1) NOT NULL DEFAULT 4.8;
        ALTER TABLE trainers ADD COLUMN IF NOT EXISTS sessions_completed INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_status_check;
        ALTER TABLE payments ADD CONSTRAINT payments_status_check CHECK (status IN ('paid', 'pending', 'refunded', 'cancelled'));

        CREATE TABLE IF NOT EXISTS schema_migrations (
          version VARCHAR(64) PRIMARY KEY,
          name TEXT NOT NULL,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS gyms (
          id SERIAL PRIMARY KEY,
          slug VARCHAR(100) UNIQUE NOT NULL,
          name VARCHAR(140) NOT NULL,
          status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'suspended')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      const migCheck = await adapter.query<{ version: string }>(
        "SELECT version FROM schema_migrations WHERE version = '002_web_push_notifications' LIMIT 1"
      );
      if (migCheck.rows.length === 0) {
        await adapter.exec(`
          INSERT INTO gyms (slug, name, status)
          SELECT 'default-club', COALESCE((SELECT gym_name FROM gym_settings LIMIT 1), 'GymOS Flagship Club'), 'active'
          WHERE NOT EXISTS (SELECT 1 FROM gyms);

          ALTER TABLE users ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE CASCADE;
          UPDATE users SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          ALTER TABLE users ALTER COLUMN gym_id SET NOT NULL;

          DO $$
          BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_id_gym_id_key') THEN
              ALTER TABLE users ADD CONSTRAINT users_id_gym_id_key UNIQUE (id, gym_id);
            END IF;
          END $$;

          ALTER TABLE notifications ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE CASCADE;
          UPDATE notifications SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          ALTER TABLE notifications ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
          ALTER TABLE notifications ADD COLUMN IF NOT EXISTS target_url VARCHAR(255) NOT NULL DEFAULT '/dashboard/notifications';
          ALTER TABLE notifications ADD COLUMN IF NOT EXISTS dedupe_key VARCHAR(160);

          ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
          ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (
            type IN (
              'registration', 'expiry', 'renewal', 'payment_received',
              'payment_due', 'attendance', 'trainer_schedule', 'announcement', 'equipment'
            )
          );

          CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_gym_dedupe
            ON notifications(gym_id, dedupe_key) WHERE dedupe_key IS NOT NULL;
          CREATE INDEX IF NOT EXISTS idx_notifications_gym_user
            ON notifications(gym_id, user_id, is_read, created_at DESC);

          CREATE TABLE IF NOT EXISTS push_subscriptions (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
            endpoint TEXT UNIQUE NOT NULL,
            p256dh TEXT NOT NULL,
            auth TEXT NOT NULL,
            user_agent TEXT NOT NULL DEFAULT '',
            device_label VARCHAR(120) NOT NULL DEFAULT 'Browser Device',
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            last_used_at TIMESTAMPTZ,
            FOREIGN KEY (user_id, gym_id) REFERENCES users(id, gym_id) ON DELETE CASCADE
          );

          CREATE INDEX IF NOT EXISTS idx_push_subs_gym_user
            ON push_subscriptions(gym_id, user_id, is_active);

          CREATE TABLE IF NOT EXISTS notification_preferences (
            user_id INTEGER PRIMARY KEY,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
            push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
            sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            events_json JSONB NOT NULL DEFAULT '{
              "registration": true,
              "expiry": true,
              "renewal": true,
              "payment_received": true,
              "payment_due": true,
              "attendance": true,
              "trainer_schedule": true,
              "announcement": true
            }'::jsonb,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            FOREIGN KEY (user_id, gym_id) REFERENCES users(id, gym_id) ON DELETE CASCADE
          );

          CREATE TABLE IF NOT EXISTS notification_delivery_logs (
            id SERIAL PRIMARY KEY,
            notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
            subscription_id INTEGER REFERENCES push_subscriptions(id) ON DELETE SET NULL,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
            status VARCHAR(24) NOT NULL CHECK (status IN ('sent', 'failed', 'expired_removed')),
            http_status INTEGER,
            error_message TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_notif_delivery_gym
            ON notification_delivery_logs(gym_id, created_at DESC);

          INSERT INTO schema_migrations (version, name)
          VALUES ('002_web_push_notifications', 'Multi-tenant Web Push subscriptions, preferences, and delivery logs')
          ON CONFLICT (version) DO NOTHING;
        `);
      }

      const mig3Check = await adapter.query<{ version: string }>(
        "SELECT version FROM schema_migrations WHERE version = '003_tenant_business_isolation' LIMIT 1"
      );
      if (mig3Check.rows.length === 0) {
        await adapter.exec(`
          BEGIN;

          DO $$
          DECLARE
            v_gym_count INTEGER;
            v_orphan_count INTEGER;
          BEGIN
            SELECT COUNT(*) INTO v_gym_count FROM gyms;
            IF v_gym_count <> 1 THEN
              RAISE EXCEPTION 'Aborted backfill: expected exactly 1 gym, found %', v_gym_count;
            END IF;

            SELECT
              (SELECT COUNT(*) FROM members WHERE plan_id IS NOT NULL AND plan_id NOT IN (SELECT id FROM membership_plans)) +
              (SELECT COUNT(*) FROM members WHERE trainer_id IS NOT NULL AND trainer_id NOT IN (SELECT id FROM trainers)) +
              (SELECT COUNT(*) FROM members WHERE workout_plan_id IS NOT NULL AND workout_plan_id NOT IN (SELECT id FROM workout_plans)) +
              (SELECT COUNT(*) FROM members WHERE diet_plan_id IS NOT NULL AND diet_plan_id NOT IN (SELECT id FROM diet_plans)) +
              (SELECT COUNT(*) FROM membership_history WHERE member_id NOT IN (SELECT id FROM members)) +
              (SELECT COUNT(*) FROM payments WHERE member_id NOT IN (SELECT id FROM members)) +
              (SELECT COUNT(*) FROM payments WHERE plan_id IS NOT NULL AND plan_id NOT IN (SELECT id FROM membership_plans)) +
              (SELECT COUNT(*) FROM attendance_logs WHERE member_id NOT IN (SELECT id FROM members)) +
              (SELECT COUNT(*) FROM workout_logs WHERE member_id NOT IN (SELECT id FROM members)) +
              (SELECT COUNT(*) FROM workout_logs WHERE workout_plan_id IS NOT NULL AND workout_plan_id NOT IN (SELECT id FROM workout_plans)) +
              (SELECT COUNT(*) FROM nutrition_logs WHERE member_id NOT IN (SELECT id FROM members)) +
              (SELECT COUNT(*) FROM nutrition_logs WHERE diet_plan_id IS NOT NULL AND diet_plan_id NOT IN (SELECT id FROM diet_plans))
            INTO v_orphan_count;

            IF v_orphan_count > 0 THEN
              RAISE EXCEPTION 'Aborted migration: found % orphaned foreign key record(s)', v_orphan_count;
            END IF;
          END $$;

          ALTER TABLE membership_plans ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE trainers ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE diet_plans ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE members ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE membership_history ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE payments ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE attendance_logs ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE workout_logs ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE nutrition_logs ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE expenses ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE equipment ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS gym_id INTEGER REFERENCES gyms(id) ON DELETE RESTRICT;

          UPDATE membership_plans SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE trainers SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE workout_plans SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE diet_plans SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE members SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE membership_history mh SET gym_id = (SELECT m.gym_id FROM members m WHERE m.id = mh.member_id) WHERE mh.gym_id IS NULL;
          UPDATE payments p SET gym_id = (SELECT m.gym_id FROM members m WHERE m.id = p.member_id) WHERE p.gym_id IS NULL;
          UPDATE attendance_logs a SET gym_id = (SELECT m.gym_id FROM members m WHERE m.id = a.member_id) WHERE a.gym_id IS NULL;
          UPDATE workout_logs w SET gym_id = (SELECT m.gym_id FROM members m WHERE m.id = w.member_id) WHERE w.gym_id IS NULL;
          UPDATE nutrition_logs n SET gym_id = (SELECT m.gym_id FROM members m WHERE m.id = n.member_id) WHERE n.gym_id IS NULL;
          UPDATE enquiries SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE expenses SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE equipment SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;
          UPDATE gym_settings SET gym_id = (SELECT id FROM gyms ORDER BY id ASC LIMIT 1) WHERE gym_id IS NULL;

          ALTER TABLE membership_plans ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE trainers ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE workout_plans ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE diet_plans ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE members ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE membership_history ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE payments ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE attendance_logs ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE workout_logs ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE nutrition_logs ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE enquiries ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE expenses ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE equipment ALTER COLUMN gym_id SET NOT NULL;
          ALTER TABLE gym_settings ALTER COLUMN gym_id SET NOT NULL;

          DO $$
          DECLARE
            v_dup_gyms TEXT;
          BEGIN
            SELECT string_agg(gym_id::text, ', ')
            INTO v_dup_gyms
            FROM (SELECT gym_id FROM gym_settings GROUP BY gym_id HAVING COUNT(*) > 1) d;
            IF v_dup_gyms IS NOT NULL THEN
              RAISE EXCEPTION 'Aborted: duplicate gym_settings rows exist for gym_id(s): %', v_dup_gyms;
            END IF;
          END $$;

          CREATE SEQUENCE IF NOT EXISTS gym_settings_id_seq;
          ALTER TABLE gym_settings ALTER COLUMN id SET DEFAULT nextval('gym_settings_id_seq');
          SELECT setval('gym_settings_id_seq', COALESCE((SELECT MAX(id) FROM gym_settings), 1));
          ALTER TABLE gym_settings ADD CONSTRAINT gym_settings_gym_id_key UNIQUE (gym_id);

          ALTER TABLE membership_plans DROP CONSTRAINT IF EXISTS membership_plans_name_key;
          ALTER TABLE membership_plans ADD CONSTRAINT membership_plans_gym_name_key UNIQUE (gym_id, name);
          ALTER TABLE membership_plans ADD CONSTRAINT membership_plans_id_gym_key UNIQUE (id, gym_id);

          ALTER TABLE trainers DROP CONSTRAINT IF EXISTS trainers_email_key;
          ALTER TABLE trainers ADD CONSTRAINT trainers_gym_email_key UNIQUE (gym_id, email);
          ALTER TABLE trainers ADD CONSTRAINT trainers_id_gym_key UNIQUE (id, gym_id);

          ALTER TABLE workout_plans ADD CONSTRAINT workout_plans_id_gym_key UNIQUE (id, gym_id);
          ALTER TABLE diet_plans ADD CONSTRAINT diet_plans_id_gym_key UNIQUE (id, gym_id);

          ALTER TABLE members DROP CONSTRAINT IF EXISTS members_member_code_key;
          ALTER TABLE members DROP CONSTRAINT IF EXISTS members_email_key;
          ALTER TABLE members ADD CONSTRAINT members_gym_code_key UNIQUE (gym_id, member_code);
          ALTER TABLE members ADD CONSTRAINT members_gym_email_key UNIQUE (gym_id, email);
          ALTER TABLE members ADD CONSTRAINT members_id_gym_key UNIQUE (id, gym_id);

          DO $$
          DECLARE
            r RECORD;
          BEGIN
            FOR r IN
              SELECT quote_ident(n.nspname) || '.' || quote_ident(cl.relname) AS fq_tbl, c.conname
              FROM pg_constraint c
              JOIN pg_class cl ON cl.oid = c.conrelid
              JOIN pg_namespace n ON n.oid = cl.relnamespace
              WHERE n.nspname = 'public'
                AND c.contype = 'f'
                AND cl.relname IN (
                  'members', 'payments', 'attendance_logs',
                  'membership_history', 'workout_logs', 'nutrition_logs'
                )
                AND array_length(c.conkey, 1) = 1
                AND EXISTS (
                  SELECT 1 FROM pg_attribute a
                  WHERE a.attrelid = c.conrelid
                    AND a.attnum = c.conkey[1]
                    AND a.attname IN ('plan_id', 'trainer_id', 'workout_plan_id', 'diet_plan_id', 'member_id')
                )
            LOOP
              EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.fq_tbl, r.conname);
            END LOOP;
          END $$;

          ALTER TABLE members ADD CONSTRAINT members_plan_gym_fkey FOREIGN KEY (plan_id, gym_id) REFERENCES membership_plans(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE members ADD CONSTRAINT members_trainer_gym_fkey FOREIGN KEY (trainer_id, gym_id) REFERENCES trainers(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE members ADD CONSTRAINT members_workout_gym_fkey FOREIGN KEY (workout_plan_id, gym_id) REFERENCES workout_plans(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE members ADD CONSTRAINT members_diet_gym_fkey FOREIGN KEY (diet_plan_id, gym_id) REFERENCES diet_plans(id, gym_id) ON DELETE RESTRICT;

          ALTER TABLE payments ADD CONSTRAINT payments_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE payments ADD CONSTRAINT payments_plan_gym_fkey FOREIGN KEY (plan_id, gym_id) REFERENCES membership_plans(id, gym_id) ON DELETE RESTRICT;

          ALTER TABLE attendance_logs ADD CONSTRAINT attendance_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE membership_history ADD CONSTRAINT memhist_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT;

          ALTER TABLE workout_logs ADD CONSTRAINT wlogs_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE workout_logs ADD CONSTRAINT wlogs_plan_gym_fkey FOREIGN KEY (workout_plan_id, gym_id) REFERENCES workout_plans(id, gym_id) ON DELETE RESTRICT;

          ALTER TABLE nutrition_logs ADD CONSTRAINT nlogs_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT;
          ALTER TABLE nutrition_logs ADD CONSTRAINT nlogs_diet_gym_fkey FOREIGN KEY (diet_plan_id, gym_id) REFERENCES diet_plans(id, gym_id) ON DELETE RESTRICT;

          CREATE INDEX IF NOT EXISTS idx_members_gym_status ON members(gym_id, status);
          CREATE INDEX IF NOT EXISTS idx_members_gym_expiry ON members(gym_id, expiry_date);
          CREATE INDEX IF NOT EXISTS idx_payments_gym_paid ON payments(gym_id, paid_at DESC);
          CREATE INDEX IF NOT EXISTS idx_attendance_gym_checkin ON attendance_logs(gym_id, check_in_at DESC);
          CREATE INDEX IF NOT EXISTS idx_expenses_gym_date ON expenses(gym_id, expense_date DESC);
          CREATE INDEX IF NOT EXISTS idx_equipment_gym ON equipment(gym_id, condition);

          INSERT INTO schema_migrations (version, name)
          VALUES ('003_tenant_business_isolation', 'Strict gym_id tenant isolation, composite FKs, and RESTRICT delete safety')
          ON CONFLICT (version) DO NOTHING;

          COMMIT;
        `);
      }

      const mig4Check = await adapter.query<{ version: string }>(
        "SELECT version FROM schema_migrations WHERE version = '004_superadmin_and_gym_profile' LIMIT 1"
      );
      if (mig4Check.rows.length === 0) {
        await adapter.exec(`
          BEGIN;

          ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
          ALTER TABLE users ADD CONSTRAINT users_role_check
            CHECK (role IN ('super_admin', 'gym_admin', 'admin', 'staff', 'trainer'));
          ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret TEXT;

          ALTER TABLE gyms ADD COLUMN IF NOT EXISTS city VARCHAR(120) NOT NULL DEFAULT '';

          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS city VARCHAR(120) NOT NULL DEFAULT '';
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS phone VARCHAR(40) NOT NULL DEFAULT '';
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS about TEXT NOT NULL DEFAULT '';
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS facilities_json JSONB NOT NULL DEFAULT '[]'::jsonb;
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS monthly_price_cents INTEGER NOT NULL DEFAULT 149900;
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS quarterly_price_cents INTEGER NOT NULL DEFAULT 399900;
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS yearly_price_cents INTEGER NOT NULL DEFAULT 1199900;

          CREATE TABLE IF NOT EXISTS profiles (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
            phone VARCHAR(40) NOT NULL DEFAULT '',
            avatar_url TEXT NOT NULL DEFAULT '',
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (user_id, gym_id)
          );

          CREATE TABLE IF NOT EXISTS staff (
            id SERIAL PRIMARY KEY,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
            full_name VARCHAR(140) NOT NULL,
            email VARCHAR(160) NOT NULL,
            phone VARCHAR(40) NOT NULL DEFAULT '',
            role_title VARCHAR(80) NOT NULL DEFAULT 'Front Desk',
            permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
            status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (gym_id, email)
          );

          CREATE TABLE IF NOT EXISTS platform_plans (
            id SERIAL PRIMARY KEY,
            slug VARCHAR(64) UNIQUE NOT NULL,
            name VARCHAR(100) NOT NULL,
            price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
            max_members INTEGER NOT NULL DEFAULT 100,
            features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS gym_subscriptions (
            id SERIAL PRIMARY KEY,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
            plan_id INTEGER NOT NULL REFERENCES platform_plans(id) ON DELETE RESTRICT,
            status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled')),
            amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
            billing_cycle VARCHAR(24) NOT NULL DEFAULT 'monthly',
            current_period_end DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days')::date,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS audit_logs (
            id SERIAL PRIMARY KEY,
            actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            actor_email VARCHAR(160) NOT NULL DEFAULT '',
            action VARCHAR(80) NOT NULL,
            target_type VARCHAR(64) NOT NULL DEFAULT '',
            target_id VARCHAR(64) NOT NULL DEFAULT '',
            details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
            ip_address VARCHAR(64) NOT NULL DEFAULT '',
            user_agent TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS auth_attempts (
            id SERIAL PRIMARY KEY,
            identifier VARCHAR(200) NOT NULL,
            failed_count INTEGER NOT NULL DEFAULT 0,
            locked_until TIMESTAMPTZ,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (identifier)
          );

          INSERT INTO platform_plans (slug, name, price_cents, max_members, features_json) VALUES
            ('starter', 'Starter', 99900, 100, '["Up to 100 members","Core CRM & Billing","Attendance"]'::jsonb),
            ('pro', 'Pro', 199900, 500, '["Up to 500 members","Trainers, Workouts & Diets","Web Push Alerts"]'::jsonb),
            ('elite', 'Elite', 399900, 99999, '["Unlimited members","Multi-branch support","Priority onboarding"]'::jsonb)
          ON CONFLICT (slug) DO NOTHING;

          INSERT INTO gym_subscriptions (gym_id, plan_id, status, amount_cents)
          SELECT g.id, p.id, 'active', p.price_cents
          FROM gyms g
          JOIN platform_plans p ON p.slug = 'pro'
          WHERE NOT EXISTS (SELECT 1 FROM gym_subscriptions gs WHERE gs.gym_id = g.id);

          INSERT INTO schema_migrations (version, name)
          VALUES ('004_superadmin_and_gym_profile', 'Super admin role, platform plans, gym subscriptions, audit logs, staff, profiles, and gym profile fields')
          ON CONFLICT (version) DO NOTHING;

          COMMIT;
        `);
      }

      const mig5Check = await adapter.query<{ version: string }>(
        "SELECT version FROM schema_migrations WHERE version = '005_member_qr_and_staff_attendance' LIMIT 1"
      );
      if (mig5Check.rows.length === 0) {
        await adapter.exec(`
          BEGIN;

          ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
          ALTER TABLE users ADD CONSTRAINT users_role_check
            CHECK (role IN ('super_admin', 'gym_admin', 'admin', 'staff', 'trainer', 'member'));
          ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
          ALTER TABLE users ADD COLUMN IF NOT EXISTS member_id INTEGER REFERENCES members(id) ON DELETE SET NULL;

          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
          ALTER TABLE gym_settings ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

          CREATE TABLE IF NOT EXISTS staff_attendance (
            id SERIAL PRIMARY KEY,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            role VARCHAR(32) NOT NULL,
            check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            check_out_at TIMESTAMPTZ,
            method VARCHAR(24) NOT NULL DEFAULT 'qr',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_staff_attendance_gym_user ON staff_attendance(gym_id, user_id, check_in_at DESC);

          INSERT INTO schema_migrations (version, name)
          VALUES ('005_member_qr_and_staff_attendance', 'Member role, must_change_password, gym lat/lng geofence, and staff_attendance')
          ON CONFLICT (version) DO NOTHING;

          COMMIT;
        `);
      }

      const mig6Check = await adapter.query<{ version: string }>(
        "SELECT version FROM schema_migrations WHERE version = '006_member_access_and_password_reset' LIMIT 1"
      );
      if (mig6Check.rows.length === 0) {
        await adapter.exec(`
          BEGIN;

          ALTER TABLE members ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

          CREATE TABLE IF NOT EXISTS password_reset_tokens (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
            token_hash VARCHAR(64) NOT NULL UNIQUE,
            expires_at TIMESTAMPTZ NOT NULL,
            used_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_hash ON password_reset_tokens(token_hash);

          INSERT INTO schema_migrations (version, name)
          VALUES ('006_member_access_and_password_reset', 'members.must_change_password and single-use password_reset_tokens')
          ON CONFLICT (version) DO NOTHING;

          COMMIT;
        `);
      }

      await seedInitialData(adapter);

      // Ensure default super_admin owner exists (non-destructive if already present)
      const saExists = await adapter.query<{ id: number }>(
        "SELECT id FROM users WHERE role = 'super_admin' LIMIT 1"
      );
      if (saExists.rows.length === 0) {
        const defaultGym = await adapter.query<{ id: number }>("SELECT id FROM gyms ORDER BY id ASC LIMIT 1");
        const saGymId = defaultGym.rows[0]?.id ?? 1;
        const saHash = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD || "OwnerSuper@123", 10);
        const saEmail = (process.env.SUPER_ADMIN_EMAIL || "owner@gymos.local").toLowerCase();
        const saTotp = process.env.SUPER_ADMIN_TOTP_SECRET || "JBSWY3DPEHPK3PXP";
        await adapter.query(
          `INSERT INTO users (name, email, password_hash, role, gym_id, totp_secret)
           VALUES ('Platform Owner', $1, $2, 'super_admin', $3, $4)
           ON CONFLICT (email) DO NOTHING`,
          [saEmail, saHash, saGymId, saTotp]
        );
      }
      await adapter.query(
        `UPDATE members SET status = 'expired', updated_at = NOW()
         WHERE status = 'active' AND expiry_date < CURRENT_DATE`
      );
    })();
  }
  await globalThis.__gymosInitPromise;
  return adapter;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  const adapter = await ensureDbReady();
  return adapter.query<T>(sql, params);
}

export function resetDbForTests(): void {
  globalThis.__gymosAdapter = undefined;
  globalThis.__gymosInitPromise = undefined;
}
