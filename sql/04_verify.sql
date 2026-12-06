-- ============================================
-- 04_verify.sql
-- Phase 2: Verification queries (read-only, no changes)
-- Run AFTER all SQL files above to confirm setup.
-- ============================================

-- 1. RLS status for every table
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled,
  forcerowsecurity AS rls_forced
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles','students','staff','courses','enrollments',
    'attendance','exams','results','resources','bookings',
    'notifications','ai_logs'
  )
ORDER BY tablename;

-- 2. Any privileges still held by anon
SELECT
  grantee,
  table_name,
  privilege_type
FROM information_schema.table_privileges
WHERE grantee = 'anon'
  AND table_schema = 'public'
ORDER BY table_name, privilege_type;

-- 3. Any policy using USING (true) -- security risk
SELECT
  polname AS policy_name,
  polrelid::regclass AS table_name,
  pg_get_expr(polqual, polrelid) AS using_expression
FROM pg_policy
WHERE pg_get_expr(polqual, polrelid) = 'true'
ORDER BY table_name, policy_name;

-- 4. Helper functions
SELECT
  proname AS function_name,
  pg_get_function_identity_arguments(oid) AS arguments
FROM pg_proc
WHERE proname = 'restrict_profile_role_changes';

-- 5. Triggers on profiles
SELECT
  tgname AS trigger_name,
  tgrelid::regclass AS table_name,
  tgenabled AS enabled
FROM pg_trigger
WHERE tgrelid = 'profiles'::regclass
  AND NOT tgisinternal;