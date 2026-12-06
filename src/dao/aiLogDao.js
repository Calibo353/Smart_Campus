import { getDb } from '../db/database.js';

export const aiLogDao = {
  create({ userId, feature, modelUsed, promptSummary, responseSummary }) {
    const res = getDb()
      .prepare(
        `INSERT INTO ai_logs (user_id, feature, model_used, prompt_summary, response_summary)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(userId || null, feature, modelUsed, promptSummary || '', responseSummary || '');
    return Number(res.lastInsertRowid);
  },

  findRecent(limit = 20) {
    return getDb()
      .prepare(`
        SELECT l.*, u.name AS user_name, u.role AS user_role
        FROM ai_logs l
        LEFT JOIN users u ON l.user_id = u.user_id
        ORDER BY l.log_id DESC
        LIMIT ?
      `)
      .all(limit);
  }
};
