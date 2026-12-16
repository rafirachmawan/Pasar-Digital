import { query } from '../../core/db.js';

export const authRepository = {
  async findByEmail(email) {
    const res = await query(
      'SELECT id, google_id, email, name, avatar_url, password_hash, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    );
    return res.rows[0] || null;
  },

  async findStoreIdByUserId(userId) {
    const res = await query(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    return res.rows[0]?.id || null;
  },

  async createUser({ id, googleId, email, name, avatarUrl, passwordHash = null }) {
    const res = await query(
      `INSERT INTO users (id, google_id, email, name, avatar_url, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6, 'BUYER')
       RETURNING id, google_id, email, name, avatar_url, role`,
      [id, googleId, email, name, avatarUrl, passwordHash]
    );
    return res.rows[0];
  },

  async updateAvatarAndSyncStore(userId, avatarUrl) {
    const res = await query(
      `UPDATE users
       SET avatar_url = $1
       WHERE id = $2
       RETURNING id, google_id, email, name, avatar_url, role`,
      [avatarUrl, userId]
    );
    await query('UPDATE stores SET logo_url = $1 WHERE user_id = $2', [
      avatarUrl,
      userId,
    ]);
    return res.rows[0] || null;
  },
};
