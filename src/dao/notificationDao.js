import { getDb } from '../db/database.js';

export const notificationDao = {
  findForUser(user) {
    return getDb()
      .prepare(`
        SELECT * FROM notifications
        WHERE recipient_role = 'all'
           OR recipient_role = ?
           OR recipient_user_id = ?
        ORDER BY notification_id DESC
        LIMIT 40
      `)
      .all(user.role, user.user_id);
  },

  create({ recipientRole = 'all', recipientUserId = null, title, message, type = 'info' }) {
    const res = getDb()
      .prepare(
        `INSERT INTO notifications (recipient_role, recipient_user_id, title, message, type, is_read)
         VALUES (?, ?, ?, ?, ?, 0)`
      )
      .run(recipientRole, recipientUserId, title, message, type);
    return getDb()
      .prepare('SELECT * FROM notifications WHERE notification_id = ?')
      .get(Number(res.lastInsertRowid));
  },

  markRead(notificationId) {
    getDb().prepare('UPDATE notifications SET is_read = 1 WHERE notification_id = ?').run(Number(notificationId));
    return { notification_id: Number(notificationId), is_read: 1 };
  }
};
