import { getDb } from '../db/database.js';

export const staffDao = {
  findAll() {
    return getDb()
      .prepare(`
        SELECT st.*,
          (SELECT COUNT(*) FROM courses c WHERE c.staff_id = st.staff_id) AS course_count
        FROM staff st
        ORDER BY st.staff_id ASC
      `)
      .all();
  },

  findById(staffId) {
    return getDb().prepare('SELECT * FROM staff WHERE staff_id = ?').get(staffId);
  },

  findByUserId(userId) {
    return getDb().prepare('SELECT * FROM staff WHERE user_id = ?').get(userId);
  },

  create({ userId, firstName, lastName, email, phone, department, role }) {
    const res = getDb()
      .prepare(
        `INSERT INTO staff (user_id, first_name, last_name, email, phone, department, role)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(userId, firstName, lastName, email, phone || '', department, role);
    return this.findById(Number(res.lastInsertRowid));
  }
};
