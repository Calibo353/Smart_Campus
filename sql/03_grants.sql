-- ============================================
-- 03_grants.sql
-- Phase 2: GRANT / REVOKE for Supabase roles
-- Safe to re-run. Run after 02d.
-- ============================================

-- Revoke everything from anon (public, unauthenticated)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;

-- Grant authenticated role read/write on tables they need
GRANT SELECT ON profiles TO authenticated;
GRANT SELECT ON students TO authenticated;
GRANT SELECT ON staff TO authenticated;
GRANT SELECT ON courses TO authenticated;
GRANT SELECT ON enrollments TO authenticated;
GRANT SELECT ON attendance TO authenticated;
GRANT SELECT ON exams TO authenticated;
GRANT SELECT ON results TO authenticated;
GRANT SELECT ON resources TO authenticated;
GRANT SELECT ON bookings TO authenticated;
GRANT SELECT ON notifications TO authenticated;
GRANT SELECT ON ai_logs TO authenticated;

-- Grant insert on bookings and notifications for authenticated users
GRANT INSERT ON bookings TO authenticated;
GRANT INSERT ON notifications TO authenticated;
GRANT INSERT ON ai_logs TO authenticated;

-- Grant update on own profile and notifications
GRANT UPDATE (full_name, roll_number, must_change_password) ON profiles TO authenticated;
GRANT UPDATE (is_read) ON notifications TO authenticated;

-- Sequences for auto-increment IDs (if using serial columns not identity)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Service-role key (used only in admin endpoint) bypasses RLS by default.
-- No GRANT needed for service role; it has full access.
-- Key must be stored ONLY in server .env, never in public/ or git.

COMMENT ON TABLE profiles IS 'Access controlled by RLS. authenticated role: limited. anon: none.';