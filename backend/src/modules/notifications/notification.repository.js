import { query as dbQuery } from '../../core/db.js';

export const notificationRepository = {
  async create({ userId, title, body, type = 'INFO' }) {
    const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const res = await dbQuery(
      `INSERT INTO user_notifications (id, user_id, title, body, type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, title, body, type, is_read, created_at`,
      [id, userId, title, body, type]
    );
    return res.rows[0];
  },

  async findByUserId(userId) {
    const res = await dbQuery(
      `SELECT id, user_id, title, body, type, is_read, created_at
       FROM user_notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [userId]
    );
    return res.rows;
  },

  async markAllRead(userId) {
    await dbQuery(
      'UPDATE user_notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
      [userId]
    );
  },
};
