import { getDb } from '../db/database.js';

export const userDao = {
  findByEmail(email) {
    return getDb().prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email);
  },

  findById(userId) {
    return getDb()
      .prepare('SELECT user_id, name, email, role, created_at FROM users WHERE user_id = ?')
      .get(userId);
  },

  create({ name, email, passwordHash, role }) {
    const res = getDb()
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return this.findById(Number(res.lastInsertRowid));
  }
};
