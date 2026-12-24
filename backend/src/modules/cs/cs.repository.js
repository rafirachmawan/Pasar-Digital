import { query } from '../../core/db.js';

export const csRepository = {
  async findStoreIdByUserId(userId) {
    const res = await query(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    return res.rows[0]?.id || null;
  },

  async findMessagesByUserId(userId) {
    const res = await query(
      `SELECT id, user_id, store_id, sender_role, message, image_url, is_read_by_admin, created_at
       FROM cs_messages
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [userId]
    );
    return res.rows;
  },

  async createMessage({ id, userId, storeId, senderRole, message, imageUrl = null, isReadByAdmin }) {
    const res = await query(
      `INSERT INTO cs_messages (id, user_id, store_id, sender_role, message, image_url, is_read_by_admin)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, user_id, store_id, sender_role, message, image_url, is_read_by_admin, created_at`,
      [id, userId, storeId, senderRole, message, imageUrl, isReadByAdmin]
    );
    return res.rows[0];
  },

  async markReadByAdmin(userId) {
    await query(
      `UPDATE cs_messages
       SET is_read_by_admin = TRUE
       WHERE user_id = $1 AND sender_role = 'USER' AND is_read_by_admin = FALSE`,
      [userId]
    );
  },

  async listThreadsForAdmin() {
    const res = await query(
      `SELECT DISTINCT ON (m.user_id)
              m.user_id,
              u.name AS user_name,
              u.email AS user_email,
              u.avatar_url AS user_avatar,
              s.id AS store_id,
              s.name AS store_name,
              s.logo_url AS store_logo,
              m.message AS last_message,
              m.sender_role AS last_sender_role,
              m.created_at AS last_at,
              (SELECT COUNT(*)::int
               FROM cs_messages um
               WHERE um.user_id = m.user_id
                 AND um.sender_role = 'USER'
                 AND um.is_read_by_admin = FALSE) AS unread_count
       FROM cs_messages m
       JOIN users u ON u.id = m.user_id
       LEFT JOIN stores s ON s.user_id = m.user_id
       ORDER BY m.user_id, m.created_at DESC`
    );
    return res.rows.sort(
      (a, b) => new Date(b.last_at).getTime() - new Date(a.last_at).getTime()
    );
  },
};
