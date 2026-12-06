-- ============================================
-- 01d_helper_functions.sql
-- Phase 2: Helper functions used by RLS policies
-- Run AFTER 01c_signup_trigger.sql, BEFORE 02a-02d.
-- All functions are SECURITY DEFINER with SET search_path = public
-- so they can read profiles without triggering RLS recursion.
-- ============================================

-- Returns true if the current authenticated user is an admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
DECLARE r TEXT;
BEGIN
  SELECT role INTO r FROM profiles WHERE user_id = auth.uid();
  RETURN r = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Returns the role of the current authenticated user ('student', 'faculty', 'admin', or '')
CREATE OR REPLACE FUNCTION current_role()
RETURNS TEXT AS $$
DECLARE r TEXT;
BEGIN
  SELECT role INTO r FROM profiles WHERE user_id = auth.uid();
  RETURN COALESCE(r, '');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Returns the staff_id of the current authenticated user (NULL if not faculty)
CREATE OR REPLACE FUNCTION current_staff_id()
RETURNS BIGINT AS $$
DECLARE sid BIGINT;
BEGIN
  SELECT staff_id INTO sid FROM staff WHERE user_id_uuid = auth.uid();
  RETURN sid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Returns the student_id of the current authenticated user (NULL if not student)
CREATE OR REPLACE FUNCTION current_student_id()
RETURNS BIGINT AS $$
DECLARE sid BIGINT;
BEGIN
  SELECT student_id INTO sid FROM students WHERE user_id_uuid = auth.uid();
  RETURN sid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

COMMENT ON FUNCTION is_admin() IS 'SECURITY DEFINER. Reads profiles to check if current user is admin. Used in RLS policies to avoid recursion.';
COMMENT ON FUNCTION current_role() IS 'SECURITY DEFINER. Returns the role of the current authenticated user from profiles.';
COMMENT ON FUNCTION current_staff_id() IS 'SECURITY DEFINER. Returns staff_id for the current faculty user.';
COMMENT ON FUNCTION current_student_id() IS 'SECURITY DEFINER. Returns student_id for the current student user.';