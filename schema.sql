-- GymOS PostgreSQL Multi-Tenant Schema (Synchronized with Migrations 002 & 003)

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

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff', 'trainer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_id_gym_id_key UNIQUE (id, gym_id)
);

CREATE TABLE IF NOT EXISTS membership_plans (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  name VARCHAR(100) NOT NULL,
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  description TEXT NOT NULL DEFAULT '',
  features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT membership_plans_gym_name_key UNIQUE (gym_id, name),
  CONSTRAINT membership_plans_id_gym_key UNIQUE (id, gym_id)
);

CREATE TABLE IF NOT EXISTS trainers (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  full_name VARCHAR(140) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  specialty VARCHAR(120) NOT NULL DEFAULT 'Strength & Conditioning',
  shift VARCHAR(64) NOT NULL DEFAULT 'Morning (6 AM - 2 PM)',
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on_leave', 'inactive')),
  active_clients INTEGER NOT NULL DEFAULT 0,
  rating NUMERIC(3,1) NOT NULL DEFAULT 4.8,
  sessions_completed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT trainers_gym_email_key UNIQUE (gym_id, email),
  CONSTRAINT trainers_id_gym_key UNIQUE (id, gym_id)
);

CREATE TABLE IF NOT EXISTS workout_plans (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  title VARCHAR(140) NOT NULL,
  goal VARCHAR(80) NOT NULL DEFAULT 'Hypertrophy',
  level VARCHAR(32) NOT NULL DEFAULT 'intermediate' CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  days_per_week INTEGER NOT NULL DEFAULT 4 CHECK (days_per_week BETWEEN 1 AND 7),
  exercises_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT workout_plans_id_gym_key UNIQUE (id, gym_id)
);

CREATE TABLE IF NOT EXISTS diet_plans (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  title VARCHAR(140) NOT NULL,
  goal VARCHAR(80) NOT NULL DEFAULT 'Lean Muscle',
  daily_calories INTEGER NOT NULL DEFAULT 2200 CHECK (daily_calories > 0),
  protein_grams INTEGER NOT NULL DEFAULT 150,
  carbs_grams INTEGER NOT NULL DEFAULT 220,
  fat_grams INTEGER NOT NULL DEFAULT 65,
  meals_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT diet_plans_id_gym_key UNIQUE (id, gym_id)
);

CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  member_code VARCHAR(32) NOT NULL,
  full_name VARCHAR(140) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  gender VARCHAR(24) NOT NULL DEFAULT 'other',
  emergency_contact VARCHAR(160) NOT NULL DEFAULT '',
  plan_id INTEGER,
  status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'frozen', 'pending')),
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  trainer_id INTEGER,
  workout_plan_id INTEGER,
  diet_plan_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT members_gym_code_key UNIQUE (gym_id, member_code),
  CONSTRAINT members_gym_email_key UNIQUE (gym_id, email),
  CONSTRAINT members_id_gym_key UNIQUE (id, gym_id),
  CONSTRAINT members_plan_gym_fkey FOREIGN KEY (plan_id, gym_id) REFERENCES membership_plans(id, gym_id) ON DELETE RESTRICT,
  CONSTRAINT members_trainer_gym_fkey FOREIGN KEY (trainer_id, gym_id) REFERENCES trainers(id, gym_id) ON DELETE RESTRICT,
  CONSTRAINT members_workout_gym_fkey FOREIGN KEY (workout_plan_id, gym_id) REFERENCES workout_plans(id, gym_id) ON DELETE RESTRICT,
  CONSTRAINT members_diet_gym_fkey FOREIGN KEY (diet_plan_id, gym_id) REFERENCES diet_plans(id, gym_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS membership_history (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  member_id INTEGER NOT NULL,
  plan_name VARCHAR(100) NOT NULL,
  event_type VARCHAR(32) NOT NULL CHECK (event_type IN ('enrolled', 'renewed', 'frozen', 'activated', 'expired')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT memhist_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  member_id INTEGER NOT NULL,
  plan_id INTEGER,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  payment_method VARCHAR(32) NOT NULL DEFAULT 'upi' CHECK (payment_method IN ('cash', 'card', 'upi', 'bank_transfer')),
  status VARCHAR(24) NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'refunded', 'cancelled')),
  reference_code VARCHAR(64) NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT payments_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT,
  CONSTRAINT payments_plan_gym_fkey FOREIGN KEY (plan_id, gym_id) REFERENCES membership_plans(id, gym_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  member_id INTEGER NOT NULL,
  check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  check_out_at TIMESTAMPTZ,
  method VARCHAR(32) NOT NULL DEFAULT 'desk' CHECK (method IN ('desk', 'qr', 'manual')),
  CONSTRAINT attendance_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS workout_logs (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  member_id INTEGER NOT NULL,
  workout_plan_id INTEGER,
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  notes TEXT NOT NULL DEFAULT '',
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT wlogs_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT,
  CONSTRAINT wlogs_plan_gym_fkey FOREIGN KEY (workout_plan_id, gym_id) REFERENCES workout_plans(id, gym_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS nutrition_logs (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  member_id INTEGER NOT NULL,
  diet_plan_id INTEGER,
  calories_consumed INTEGER NOT NULL DEFAULT 2000,
  protein_grams INTEGER NOT NULL DEFAULT 140,
  notes TEXT NOT NULL DEFAULT '',
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT nlogs_member_gym_fkey FOREIGN KEY (member_id, gym_id) REFERENCES members(id, gym_id) ON DELETE RESTRICT,
  CONSTRAINT nlogs_diet_gym_fkey FOREIGN KEY (diet_plan_id, gym_id) REFERENCES diet_plans(id, gym_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS enquiries (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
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
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(48) NOT NULL DEFAULT 'utilities' CHECK (category IN ('rent', 'utilities', 'equipment', 'salaries', 'maintenance', 'marketing', 'other')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'Strength',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  min_stock INTEGER NOT NULL DEFAULT 1 CHECK (min_stock >= 0),
  condition VARCHAR(32) NOT NULL DEFAULT 'good' CHECK (condition IN ('excellent', 'good', 'needs_maintenance', 'out_of_order')),
  last_maintained_at DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gym_settings (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL UNIQUE REFERENCES gyms(id) ON DELETE RESTRICT,
  gym_name VARCHAR(140) NOT NULL DEFAULT 'GymOS Flagship Club',
  support_email VARCHAR(160) NOT NULL DEFAULT 'support@gymos.local',
  support_phone VARCHAR(32) NOT NULL DEFAULT '+91 98000 00000',
  address TEXT NOT NULL DEFAULT 'Sector 18, Gurugram, Haryana',
  operating_hours VARCHAR(100) NOT NULL DEFAULT '05:30 AM - 10:30 PM',
  currency VARCHAR(16) NOT NULL DEFAULT 'INR',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(32) NOT NULL DEFAULT 'announcement' CHECK (
    type IN ('registration', 'expiry', 'renewal', 'payment_received', 'payment_due', 'attendance', 'trainer_schedule', 'announcement', 'equipment')
  ),
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  target_url VARCHAR(255) NOT NULL DEFAULT '/dashboard/notifications',
  dedupe_key VARCHAR(160),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id INTEGER PRIMARY KEY,
  gym_id INTEGER NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
  push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  events_json JSONB NOT NULL DEFAULT '{"registration":true,"expiry":true,"renewal":true,"payment_received":true,"payment_due":true,"attendance":true,"trainer_schedule":true,"announcement":true}'::jsonb,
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

CREATE INDEX IF NOT EXISTS idx_members_gym_status ON members(gym_id, status);
CREATE INDEX IF NOT EXISTS idx_members_gym_expiry ON members(gym_id, expiry_date);
CREATE INDEX IF NOT EXISTS idx_payments_gym_paid ON payments(gym_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_gym_checkin ON attendance_logs(gym_id, check_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_gym_date ON expenses(gym_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_equipment_gym ON equipment(gym_id, condition);
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_gym_dedupe ON notifications(gym_id, dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_gym_user ON notifications(gym_id, user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_push_subs_gym_user ON push_subscriptions(gym_id, user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_notif_delivery_gym ON notification_delivery_logs(gym_id, created_at DESC);
