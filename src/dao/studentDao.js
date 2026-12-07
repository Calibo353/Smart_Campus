import { getDb } from '../db/database.js';

export const studentDao = {
  findAll() {
    return getDb()
      .prepare(`
        SELECT s.*,
          COALESCE((
            SELECT ROUND(100.0 * SUM(CASE WHEN a.status = 'Present' THEN 1 WHEN a.status = 'Late' THEN 0.5 ELSE 0 END) / NULLIF(COUNT(*), 0), 1)
            FROM attendance a WHERE a.student_id = s.student_id
          ), 100.0) AS attendance_pct,
          COALESCE((
            SELECT ROUND(AVG(100.0 * r.marks_obtained / NULLIF(e.total_marks, 0)), 1)
            FROM results r JOIN exams e ON r.exam_id = e.exam_id
            WHERE r.student_id = s.student_id
          ), 0.0) AS avg_score_pct,
          COALESCE((
            SELECT SUM(c.credits)
            FROM enrollments en JOIN courses c ON en.course_id = c.course_id
            WHERE en.student_id = s.student_id
          ), 0) AS total_credits
        FROM students s
        ORDER BY s.student_id ASC
      `)
      .all();
  },

  findById(studentId) {
    return getDb()
      .prepare(`
        SELECT s.*,
          COALESCE((
            SELECT ROUND(100.0 * SUM(CASE WHEN a.status = 'Present' THEN 1 WHEN a.status = 'Late' THEN 0.5 ELSE 0 END) / NULLIF(COUNT(*), 0), 1)
            FROM attendance a WHERE a.student_id = s.student_id
          ), 100.0) AS attendance_pct,
          COALESCE((
            SELECT ROUND(AVG(100.0 * r.marks_obtained / NULLIF(e.total_marks, 0)), 1)
            FROM results r JOIN exams e ON r.exam_id = e.exam_id
            WHERE r.student_id = s.student_id
          ), 0.0) AS avg_score_pct,
          COALESCE((
            SELECT SUM(c.credits)
            FROM enrollments en JOIN courses c ON en.course_id = c.course_id
            WHERE en.student_id = s.student_id
          ), 0) AS total_credits
        FROM students s
        WHERE s.student_id = ?
      `)
      .get(studentId);
  },

  findByUserId(userId) {
    const row = getDb().prepare('SELECT student_id FROM students WHERE user_id = ?').get(userId);
    return row ? this.findById(row.student_id) : null;
  },

  findByRollNumber(rollNumber) {
    return getDb().prepare('SELECT student_id FROM students WHERE LOWER(roll_number) = LOWER(?)').get(rollNumber);
  },

  create({ userId, firstName, lastName, email, phone, department, year, rollNumber }) {
    const res = getDb()
      .prepare(
        `INSERT INTO students (user_id, first_name, last_name, email, phone, department, year, roll_number, xp_points, streak_days, badge)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 150, 1, 'New Scholar')`
      )
      .run(userId, firstName, lastName, email, phone || '', department, Number(year), rollNumber);
    return this.findById(Number(res.lastInsertRowid));
  },

  update(studentId, fields) {
    const existing = this.findById(studentId);
    if (!existing) return null;
    getDb()
      .prepare(
        `UPDATE students
         SET first_name = ?, last_name = ?, phone = ?, department = ?, year = ?, xp_points = ?, streak_days = ?, badge = ?
         WHERE student_id = ?`
      )
      .run(
        fields.firstName ?? existing.first_name,
        fields.lastName ?? existing.last_name,
        fields.phone ?? existing.phone,
        fields.department ?? existing.department,
        Number(fields.year ?? existing.year),
        Number(fields.xpPoints ?? existing.xp_points),
        Number(fields.streakDays ?? existing.streak_days),
        fields.badge ?? existing.badge,
        studentId
      );
    return this.findById(studentId);
  },

  addXp(studentId, delta) {
    getDb()
      .prepare('UPDATE students SET xp_points = xp_points + ? WHERE student_id = ?')
      .run(delta, studentId);
    return this.findById(studentId);
  },

  remove(studentId) {
    const student = this.findById(studentId);
    if (!student) return false;
    if (student.user_id) {
      getDb().prepare('DELETE FROM users WHERE user_id = ?').run(student.user_id);
    } else {
      getDb().prepare('DELETE FROM students WHERE student_id = ?').run(studentId);
    }
    return true;
  }
};
