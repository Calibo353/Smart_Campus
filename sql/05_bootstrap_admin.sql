-- ============================================
-- 05_bootstrap_admin.sql
-- Phase 2: Create the first admin profile
-- Run AFTER 04_verify.sql, from the Supabase SQL Editor.
-- EDIT: Replace 'YOUR_ADMIN_EMAIL@college.edu' with your actual email.
-- ============================================

-- Step 1: The user must already exist in auth.users (they signed up or were invited)
-- Step 2: Link their auth.users id to profiles with role = 'admin'
--         The role trigger allows this because auth.uid() IS NULL in SQL Editor.

INSERT INTO profiles (user_id, role, full_name, email, must_change_password)
SELECT
  au.id,
  'admin',
  COALESCE(au.raw_user_meta_data->>'full_name', 'Admin User'),
  au.email,
  FALSE
FROM auth.users au
WHERE au.email = 'YOUR_ADMIN_EMAIL@college.edu'
  AND NOT EXISTS (
    SELECT 1 FROM profiles p WHERE p.user_id = au.id
  );

COMMENT ON TABLE profiles IS 'Bootstrap: first admin created via SQL Editor. auth.uid() is NULL so role trigger allows admin role assignment.';