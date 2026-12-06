import { getDb } from '../db/database.js';
import { computeGrade } from '../db/seed.js';

export const examDao = {
  findAllExams() {
    return getDb()
      .prepare(`
        SELECT e.*, c.course_name, c.course_code, c.department,
          (SELECT COUNT(*) FROM results r WHERE r.exam_id = e.exam_id) AS graded_count,
          (SELECT ROUND(AVG(r.marks_obtained), 1) FROM results r WHERE r.exam_id = e.exam_id) AS avg_marks
        FROM exams e
        JOIN courses c ON e.course_id = c.course_id
        ORDER BY e.exam_date DESC
      `)
      .all();
  },

  createExam({ courseId, examName, examDate, totalMarks }) {
    const res = getDb()
      .prepare('INSERT INTO exams (course_id, exam_name, exam_date, total_marks) VALUES (?, ?, ?, ?)')
      .run(Number(courseId), examName, examDate, Number(totalMarks || 100));
    return getDb().prepare('SELECT * FROM exams WHERE exam_id = ?').get(Number(res.lastInsertRowid));
  },

  findResults({ studentId, examId } = {}) {
    const clauses = [];
    const params = [];
    if (studentId) {
      clauses.push('r.student_id = ?');
      params.push(Number(studentId));
    }
    if (examId) {
      clauses.push('r.exam_id = ?');
      params.push(Number(examId));
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return getDb()
      .prepare(`
        SELECT r.*, e.exam_name, e.exam_date, e.total_marks,
               c.course_id, c.course_name, c.course_code, c.department,
               s.first_name || ' ' || s.last_name AS student_name, s.roll_number
        FROM results r
        JOIN exams e ON r.exam_id = e.exam_id
        JOIN courses c ON e.course_id = c.course_id
        JOIN students s ON r.student_id = s.student_id
        ${where}
        ORDER BY e.exam_date DESC, r.marks_obtained DESC
      `)
      .all(...params);
  },

  upsertResult({ studentId, examId, marksObtained }) {
    const exam = getDb().prepare('SELECT total_marks FROM exams WHERE exam_id = ?').get(Number(examId));
    if (!exam) throw new Error('Exam not found');
    const grade = computeGrade(Number(marksObtained), exam.total_marks);
    getDb()
      .prepare(`
        INSERT INTO results (student_id, exam_id, marks_obtained, grade)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(student_id, exam_id) DO UPDATE SET marks_obtained = excluded.marks_obtained, grade = excluded.grade
      `)
      .run(Number(studentId), Number(examId), Number(marksObtained), grade);
    return { student_id: Number(studentId), exam_id: Number(examId), marks_obtained: Number(marksObtained), grade };
  }
};
