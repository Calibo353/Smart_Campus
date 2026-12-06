-- ============================================
-- 02c_rls_attendance_exams_results.sql
-- Phase 2: RLS for attendance, exams, results
-- Safe to re-run. Run after 02b.
-- Uses helper functions (is_admin, current_staff_id, current_student_id).
-- ============================================

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS attendance_own_read ON attendance;
CREATE POLICY attendance_own_read ON attendance
  FOR SELECT USING (
    current_student_id() = attendance.student_id
  );

DROP POLICY IF EXISTS attendance_admin_all ON attendance;
CREATE POLICY attendance_admin_all ON attendance
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS attendance_faculty_course ON attendance;
CREATE POLICY attendance_faculty_course ON attendance
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM courses c
      WHERE c.course_id = attendance.course_id
        AND c.staff_id = current_staff_id()
    )
  );

DROP POLICY IF EXISTS exams_auth_read ON exams;
CREATE POLICY exams_auth_read ON exams
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS exams_admin_all ON exams;
CREATE POLICY exams_admin_all ON exams
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS exams_faculty_course ON exams;
CREATE POLICY exams_faculty_course ON exams
  FOR ALL USING (
    c.staff_id = current_staff_id()
  );

DROP POLICY IF EXISTS results_own_read ON results;
CREATE POLICY results_own_read ON results
  FOR SELECT USING (
    current_student_id() = results.student_id
  );

DROP POLICY IF EXISTS results_admin_all ON results;
CREATE POLICY results_admin_all ON results
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS results_faculty_course ON results;
CREATE POLICY results_faculty_course ON results
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM exams e
      JOIN courses c ON c.course_id = e.course_id
      WHERE e.exam_id = results.exam_id
        AND c.staff_id = current_staff_id()
    )
  );