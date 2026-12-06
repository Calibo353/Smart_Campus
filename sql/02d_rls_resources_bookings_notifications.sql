-- ============================================
-- 02d_rls_resources_bookings_notifications.sql
-- Phase 2: RLS for resources, bookings, notifications, ai_logs
-- Safe to re-run. Run after 02c.
-- Uses helper functions (is_admin, current_role, current_student_id).
-- ============================================

ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS resources_auth_read ON resources;
CREATE POLICY resources_auth_read ON resources
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS resources_admin_all ON resources;
CREATE POLICY resources_admin_all ON resources
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS bookings_own_read ON bookings;
CREATE POLICY bookings_own_read ON bookings
  FOR SELECT USING (
    current_student_id() = bookings.student_id
  );

DROP POLICY IF EXISTS bookings_admin_all ON bookings;
CREATE POLICY bookings_admin_all ON bookings
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS bookings_student_create ON bookings;
CREATE POLICY bookings_student_create ON bookings
  FOR INSERT WITH CHECK (
    current_role() = 'student'
    AND current_student_id() = bookings.student_id
  );

DROP POLICY IF EXISTS notifications_own_read ON notifications;
CREATE POLICY notifications_own_read ON notifications
  FOR SELECT USING (
    recipient_user_id = auth.uid()
    OR recipient_role = 'all'
    OR recipient_role = current_role()
  );

DROP POLICY IF EXISTS notifications_admin_all ON notifications;
CREATE POLICY notifications_admin_all ON notifications
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS ai_logs_own_read ON ai_logs;
CREATE POLICY ai_logs_own_read ON ai_logs
  FOR SELECT USING (
    auth.uid() = ai_logs.user_id
  );

DROP POLICY IF EXISTS ai_logs_admin_all ON ai_logs;
CREATE POLICY ai_logs_admin_all ON ai_logs
  FOR ALL USING (is_admin());