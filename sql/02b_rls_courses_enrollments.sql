-- ============================================
-- 02b_rls_courses_enrollments.sql
-- Phase 2: RLS for courses, enrollments
-- Safe to re-run. Run after 02a.
-- Uses helper functions (is_admin, current_staff_id, current_student_id).
-- ============================================

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS courses_auth_read ON courses;
CREATE POLICY courses_auth_read ON courses
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS courses_admin_all ON courses;
CREATE POLICY courses_admin_all ON courses
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS courses_faculty_own ON courses;
CREATE POLICY courses_faculty_own ON courses
  FOR ALL USING (
    c.staff_id = current_staff_id()
  );

DROP POLICY IF EXISTS enrollments_own_read ON enrollments;
CREATE POLICY enrollments_own_read ON enrollments
  FOR SELECT USING (
    current_student_id() = enrollments.student_id
  );

DROP POLICY IF EXISTS enrollments_admin_all ON enrollments;
CREATE POLICY enrollments_admin_all ON enrollments
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS enrollments_faculty_course ON enrollments;
CREATE POLICY enrollments_faculty_course ON enrollments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM courses c
      WHERE c.course_id = enrollments.course_id
        AND c.staff_id = current_staff_id()
    )
  );