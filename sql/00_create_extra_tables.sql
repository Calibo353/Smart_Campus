-- ============================================
-- 00_create_extra_tables.sql
-- Phase 2: Creates notifications, resources, bookings, ai_logs
-- Must run BEFORE RLS files (02a-02d).
-- Safe to re-run: IF NOT EXISTS on all tables.
-- Uses BIGINT for table IDs, UUID for user_id links.
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
  notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recipient_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_role TEXT DEFAULT 'all' CHECK (recipient_role IN ('all', 'student', 'faculty', 'admin')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resources (
  resource_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  department TEXT NOT NULL,
  file_path TEXT,
  description TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  upload_date DATE DEFAULT CURRENT_DATE,
  is_bookable BOOLEAN DEFAULT FALSE,
  booking_fee REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bookings (
  booking_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  resource_id BIGINT NOT NULL REFERENCES resources(resource_id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  status TEXT DEFAULT 'Confirmed',
  fee_amount REAL DEFAULT 0,
  payment_status TEXT DEFAULT 'Paid',
  payment_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_logs (
  log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  feature TEXT NOT NULL,
  model_used TEXT NOT NULL,
  prompt_summary TEXT,
  response_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);