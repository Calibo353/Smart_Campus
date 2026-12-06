import { getDb } from '../db/database.js';

export const attendanceDao = {
  findAll({ courseId, studentId, date } = {}) {
    const clauses = [];
    const params = [];
    if (courseId) {
      clauses.push('a.course_id = ?');
      params.push(Number(courseId));
    }
    if (studentId) {
      clauses.push('a.student_id = ?');
      params.push(Number(studentId));
    }
    if (date) {
      clauses.push('a.date = ?');
      params.push(date);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return getDb()
      .prepare(`
        SELECT a.*, s.first_name || ' ' || s.last_name AS student_name, s.roll_number, s.department,
               c.course_name, c.course_code
        FROM attendance a
        JOIN students s ON a.student_id = s.student_id
        JOIN courses c ON a.course_id = c.course_id
        ${where}
        ORDER BY a.date DESC, s.roll_number ASC
      `)
      .all(...params);
  },

  upsertRecord({ studentId, courseId, date, status }) {
    getDb()
      .prepare(`
        INSERT INTO attendance (student_id, course_id, date, status)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(student_id, course_id, date) DO UPDATE SET status = excluded.status
      `)
      .run(Number(studentId), Number(courseId), date, status);
  },

  getRecentByStudent(studentId, limit = 15) {
    return getDb()
      .prepare(`
        SELECT a.date, a.status, c.course_code
        FROM attendance a
        JOIN courses c ON a.course_id = c.course_id
        WHERE a.student_id = ?
        ORDER BY a.date DESC
        LIMIT ?
      `)
      .all(studentId, limit);
  },

  getDailyTrend() {
    return getDb()
      .prepare(`
        SELECT date,
          ROUND(100.0 * SUM(CASE WHEN status = 'Present' THEN 1 WHEN status = 'Late' THEN 0.5 ELSE 0 END) / COUNT(*), 1) AS attendance_rate,
          COUNT(*) AS total_marks
        FROM attendance
        GROUP BY date
        ORDER BY date ASC
      `)
      .all();
  }
};
