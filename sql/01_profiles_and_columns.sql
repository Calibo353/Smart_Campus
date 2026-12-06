-- ============================================
-- 01_profiles_and_columns.sql
-- Phase 2: Supabase profiles + roll_number + must_change_password + user_id links
-- Uses profiles.user_id (UUID) as primary key, matching your live profiles table.
-- Run AFTER 00_create_extra_tables.sql, BEFORE 01b_profiles_role_trigger.sql.
-- Safe to re-run: IF NOT EXISTS and DO blocks.
-- ============================================

-- 1. Profiles table uses user_id (UUID) as primary key, matching your live schema.
--    If profiles already exists with user_id, this is a no-op.
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'faculty', 'admin')) DEFAULT 'student',
  full_name TEXT,
  email TEXT,
  roll_number VARCHAR(40) UNIQUE,
  must_change_password BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Add missing columns to profiles if your live table lacks them
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'roll_number'
  ) THEN
    ALTER TABLE profiles ADD COLUMN roll_number VARCHAR(40) UNIQUE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'must_change_password'
  ) THEN
    ALTER TABLE profiles ADD COLUMN must_change_password BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- 3. Index on roll_number for fast student login lookups
CREATE INDEX IF NOT EXISTS idx_profiles_roll_number ON profiles(roll_number);

-- 4. Add user_id_uuid to students if missing -- links to profiles.user_id / auth.users.id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'students' AND column_name = 'user_id_uuid'
  ) THEN
    ALTER TABLE students ADD COLUMN user_id_uuid UUID;
  END IF;
END $$;

-- 5. Add must_change_password to students if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'students' AND column_name = 'must_change_password'
  ) THEN
    ALTER TABLE students ADD COLUMN must_change_password BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- 6. Add user_id_uuid to staff if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'staff' AND column_name = 'user_id_uuid'
  ) THEN
    ALTER TABLE staff ADD COLUMN user_id_uuid UUID;
  END IF;
END $$;

-- 7. Add must_change_password to staff if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'staff' AND column_name = 'must_change_password'
  ) THEN
    ALTER TABLE staff ADD COLUMN must_change_password BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- 8. Comments
COMMENT ON TABLE profiles IS 'Supabase Auth-linked profile table. user_id is the primary key. Role is the source of truth.';
COMMENT ON COLUMN profiles.user_id IS 'Links to auth.users.id (Supabase Auth).';
COMMENT ON COLUMN profiles.roll_number IS 'Unique student roll number used for Student Portal login.';
COMMENT ON COLUMN profiles.must_change_password IS 'Forces password change on first login after admin account creation.';
COMMENT ON COLUMN students.user_id_uuid IS 'Links student row to Supabase auth user (profiles.user_id).';
COMMENT ON COLUMN staff.user_id_uuid IS 'Links staff row to Supabase auth user (profiles.user_id).';