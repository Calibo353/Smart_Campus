import { getDb } from '../db/database.js';

export const courseDao = {
  findAll() {
    return getDb()
      .prepare(`
        SELECT c.*,
          st.first_name || ' ' || st.last_name AS faculty_name,
          (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.course_id) AS enrolled_count
        FROM courses c
        LEFT JOIN staff st ON c.staff_id = st.staff_id
        ORDER BY c.course_code ASC
      `)
      .all();
  },

  findById(courseId) {
    return getDb()
      .prepare(`
        SELECT c.*,
          st.first_name || ' ' || st.last_name AS faculty_name
        FROM courses c
        LEFT JOIN staff st ON c.staff_id = st.staff_id
        WHERE c.course_id = ?
      `)
      .get(courseId);
  },

  findByStudent(studentId) {
    return getDb()
      .prepare(`
        SELECT c.*,
          e.enrolled_on,
          st.first_name || ' ' || st.last_name AS faculty_name,
          (SELECT COUNT(*) FROM attendance a WHERE a.student_id = e.student_id AND a.course_id = c.course_id) AS sessions_conducted,
          COALESCE((SELECT SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) FROM attendance a WHERE a.student_id = e.student_id AND a.course_id = c.course_id), 0) AS sessions_present,
          COALESCE((SELECT SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) FROM attendance a WHERE a.student_id = e.student_id AND a.course_id = c.course_id), 0) AS sessions_late,
          COALESCE((SELECT SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) FROM attendance a WHERE a.student_id = e.student_id AND a.course_id = c.course_id), 0) AS sessions_absent,
          COALESCE((
            SELECT ROUND(100.0 * SUM(CASE WHEN a.status = 'Present' THEN 1 WHEN a.status = 'Late' THEN 0.5 ELSE 0 END) / NULLIF(COUNT(*), 0), 1)
            FROM attendance a WHERE a.student_id = e.student_id AND a.course_id = c.course_id
          ), 100.0) AS course_attendance_pct
        FROM enrollments e
        JOIN courses c ON e.course_id = c.course_id
        LEFT JOIN staff st ON c.staff_id = st.staff_id
        WHERE e.student_id = ?
        ORDER BY c.course_code ASC
      `)
      .all(studentId);
  },

  create({ courseName, courseCode, department, credits, staffId }) {
    const res = getDb()
      .prepare(
        `INSERT INTO courses (course_name, course_code, department, credits, staff_id)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(courseName, courseCode, department, Number(credits || 3), staffId || null);
    return this.findById(Number(res.lastInsertRowid));
  },

  enrollStudent(studentId, courseId) {
    getDb()
      .prepare('INSERT OR IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)')
      .run(studentId, courseId);
    return { student_id: studentId, course_id: courseId };
  },

  getEnrolledStudents(courseId) {
    return getDb()
      .prepare(`
        SELECT s.student_id, s.first_name, s.last_name, s.roll_number, s.department, s.year
        FROM enrollments e
        JOIN students s ON e.student_id = s.student_id
        WHERE e.course_id = ?
        ORDER BY s.roll_number ASC
      `)
      .all(courseId);
  }
};
