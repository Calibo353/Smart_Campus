-- ============================================
-- 01c_signup_trigger.sql
-- Phase 2: Auto-create student profile on public sign-up
-- Run AFTER 01b_profiles_role_trigger.sql.
-- Safe to re-run: DROP FUNCTION/TRIGGER IF EXISTS before CREATE.
-- ============================================

-- When a user signs up via Supabase Auth (public sign-up),
-- automatically create a profiles row with role = 'student'.
CREATE OR REPLACE FUNCTION create_student_profile_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (user_id, role, full_name, email, must_change_password)
  VALUES (
    NEW.id,
    'student',
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    FALSE
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_create_student_profile ON auth.users;
CREATE TRIGGER trigger_create_student_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_student_profile_on_signup();

COMMENT ON TRIGGER trigger_create_student_profile ON auth.users IS
  'Auto-creates a student-role profile for every new sign-up. Public sign-ups always get student role.';