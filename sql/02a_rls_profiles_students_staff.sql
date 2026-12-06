-- ============================================
-- 02a_rls_profiles_students_staff.sql
-- Phase 2: RLS for profiles, students, staff
-- Safe to re-run. Run after 01d_helper_functions.sql.
-- Uses profiles.user_id (UUID) and helper functions (is_admin, current_student_id, current_staff_id).
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_own_read ON profiles;
CREATE POLICY profiles_own_read ON profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS profiles_admin_all ON profiles;
CREATE POLICY profiles_admin_all ON profiles
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS students_own_read ON students;
CREATE POLICY students_own_read ON students
  FOR SELECT USING (
    current_student_id() = students.student_id
  );

DROP POLICY IF EXISTS students_admin_all ON students;
CREATE POLICY students_admin_all ON students
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS students_faculty_enrolled ON students;
CREATE POLICY students_faculty_enrolled ON students
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM staff s
      JOIN courses c ON c.staff_id = s.staff_id
      JOIN enrollments e ON e.course_id = c.course_id
      WHERE s.user_id_uuid = auth.uid()
        AND e.student_id = students.student_id
    )
  );

DROP POLICY IF EXISTS staff_own_read ON staff;
CREATE POLICY staff_own_read ON staff
  FOR SELECT USING (
    current_staff_id() = staff.staff_id
  );

DROP POLICY IF EXISTS staff_admin_all ON staff;
CREATE POLICY staff_admin_all ON staff
  FOR ALL USING (is_admin());