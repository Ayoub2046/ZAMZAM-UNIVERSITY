-- ============================================================
-- ZUST Student Evaluation System - Supabase Migration Script
-- Run this in your Supabase SQL Editor to create all tables
-- ============================================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Data Entry',
  status TEXT NOT NULL DEFAULT 'Active',
  password TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ
);

-- 2. EVALUATIONS TABLE
CREATE TABLE IF NOT EXISTS evaluations (
  id TEXT PRIMARY KEY,
  student_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  school_name TEXT NOT NULL,
  graduation_year INTEGER,
  date_of_visit DATE NOT NULL,
  want_to_study BOOLEAN NOT NULL DEFAULT false,
  reasons_yes TEXT[],
  reasons_yes_other TEXT,
  reasons_no TEXT[],
  reasons_no_other TEXT,
  interested_faculty TEXT,
  interested_department TEXT,
  study_shift TEXT,
  hear_about_zust TEXT[],
  hear_about_zust_other TEXT,
  comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT NOT NULL DEFAULT 'system',
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ
);

-- 3. ACTIVITY LOGS TABLE
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SYSTEM SETTINGS TABLE
CREATE TABLE IF NOT EXISTS system_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  logo_url TEXT DEFAULT '',
  yearly_targets JSONB DEFAULT '{}'
);

-- Safe upgrades for existing databases (run BEFORE insert that uses new columns)
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS portal_display_name TEXT DEFAULT 'adminHMD';

-- Insert default row for settings (only if not exists)
INSERT INTO system_settings (id, logo_url, portal_display_name, yearly_targets)
VALUES (1, '', 'adminHMD', '{}')
ON CONFLICT (id) DO NOTHING;

UPDATE system_settings SET portal_display_name = 'adminHMD'
WHERE id = 1 AND (portal_display_name IS NULL OR portal_display_name = '');

-- 5. SEED DEFAULT ADMIN USERS (only if table is empty)
INSERT INTO users (id, email, name, role, status, password, created_at)
SELECT 'usr_1', 'admin@zust.edu.so', 'Dr. Ayoub Adam', 'Admin', 'Active', 'admin123', '2025-01-10T08:00:00Z'
WHERE NOT EXISTS (SELECT 1 FROM users);

INSERT INTO users (id, email, name, role, status, password, created_at)
SELECT 'usr_2', 'fatima.mohamed@zust.edu.so', 'Fatima Mohamed', 'Admin', 'Active', 'fatima123', '2025-02-15T09:30:00Z'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = 'usr_2');

INSERT INTO users (id, email, name, role, status, password, created_at)
SELECT 'usr_3', 'abdi.ali@zust.edu.so', 'Abdi Ali Yusuf', 'Data Entry', 'Active', 'abdi123', '2025-05-20T11:15:00Z'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = 'usr_3');

-- ============================================================
-- DONE! All tables are ready.
-- ============================================================
