import { query as dbQuery } from '../../core/db.js';
import { sendPushToUser } from './push_sender.js';

export const notificationRepository = {
  async create({ userId, title, body, type = 'INFO' }) {
    const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const res = await dbQuery(
      `INSERT INTO user_notifications (id, user_id, title, body, type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, title, body, type, is_read, created_at`,
      [id, userId, title, body, type]
    );
    const created = res.rows[0];
    // Await push send so Vercel Serverless does not terminate before delivery
    await sendPushToUser(userId, { title, body, data: { type, notificationId: id } }).catch(() => {});
    return created;
  },

  async savePushToken(userId, token, platform = 'android') {
    await dbQuery(
      `INSERT INTO push_tokens (user_id, token, platform, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (token)
       DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, updated_at = NOW()`,
      [userId, token, platform]
    );
  },

  async deletePushToken(userId, token) {
    if (token) {
      await dbQuery(
        'DELETE FROM push_tokens WHERE user_id = $1 AND token = $2',
        [userId, token]
      );
    } else {
      await dbQuery('DELETE FROM push_tokens WHERE user_id = $1', [userId]);
    }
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
