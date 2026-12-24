import { query as dbQuery } from '../../core/db.js';

export const chatRepository = {
  async findStoreById(storeId) {
    const res = await dbQuery(
      'SELECT id, user_id, name, logo_url FROM stores WHERE id = $1 LIMIT 1',
      [storeId]
    );
    return res.rows[0] || null;
  },

  async findThreadsForUser(userId) {
    const res = await dbQuery(
      `WITH latest AS (
         SELECT DISTINCT ON (sm.store_id, sm.buyer_id)
                sm.store_id, sm.buyer_id, sm.sender_role, sm.message, sm.created_at
         FROM store_messages sm
         JOIN stores s ON s.id = sm.store_id
         WHERE sm.buyer_id = $1 OR s.user_id = $1
         ORDER BY sm.store_id, sm.buyer_id, sm.created_at DESC
       )
       SELECT l.store_id, s.name AS store_name, s.logo_url AS store_logo, s.user_id AS store_owner_id,
              l.buyer_id, u.name AS buyer_name, u.avatar_url AS buyer_avatar,
              l.sender_role, l.message AS last_message, l.created_at AS last_at
       FROM latest l
       JOIN stores s ON s.id = l.store_id
       JOIN users u ON u.id = l.buyer_id
       ORDER BY l.created_at DESC`,
      [userId]
    );
    return res.rows;
  },

  async findMessages(storeId, buyerId) {
    const res = await dbQuery(
      `SELECT id, store_id, buyer_id, sender_role, message, image_url, created_at
       FROM store_messages
       WHERE store_id = $1 AND buyer_id = $2
       ORDER BY created_at ASC`,
      [storeId, buyerId]
    );
    return res.rows;
  },

  async insertMessage({ id, storeId, buyerId, senderRole, message, imageUrl = null }) {
    const res = await dbQuery(
      `INSERT INTO store_messages (id, store_id, buyer_id, sender_role, message, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, store_id, buyer_id, sender_role, message, image_url, created_at`,
      [id, storeId, buyerId, senderRole, message, imageUrl]
    );
    return res.rows[0];
  },
};
