-- ============================================
-- 01b_profiles_role_trigger.sql
-- Phase 2: Role protection trigger on profiles
-- Run AFTER 01_profiles_and_columns.sql.
-- Safe to re-run: DROP FUNCTION/TRIGGER IF EXISTS before CREATE.
-- ============================================

-- Function: blocks INSERT of admin/faculty profiles unless caller is admin
--           blocks UPDATE of role column unless caller is admin
--           auth.uid() is NULL when called by postgres owner or service_role -> allowed
CREATE OR REPLACE FUNCTION restrict_profile_role_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow when called from SQL Editor (postgres) or service_role (auth.uid() is NULL)
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role IN ('admin', 'faculty') THEN
      IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'
      ) THEN
        RAISE EXCEPTION 'Only admins can create admin or faculty profiles';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.role IS DISTINCT FROM NEW.role THEN
      IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'
      ) THEN
        RAISE EXCEPTION 'Only admins can change the role column';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY INVOKER;

DROP TRIGGER IF EXISTS trigger_profiles_role_protection ON profiles;
CREATE TRIGGER trigger_profiles_role_protection
  BEFORE INSERT OR UPDATE OF role ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION restrict_profile_role_changes();

COMMENT ON TRIGGER trigger_profiles_role_protection ON profiles IS
  'Prevents non-admins from inserting admin/faculty profiles or changing any user role. Allows postgres/service_role (auth.uid() IS NULL).';