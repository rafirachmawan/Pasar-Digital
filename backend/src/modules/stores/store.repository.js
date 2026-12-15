import { query as dbQuery, withTransaction } from '../../core/db.js';

export const storeRepository = {
  async findByUserId(userId) {
    const result = await dbQuery(
      'SELECT id, user_id, name, slug, description, logo_url, bank_info, balance FROM stores WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    return result.rows[0] || null;
  },

  async findPublicById(storeId) {
    const result = await dbQuery(
      'SELECT id, name, slug, description, logo_url FROM stores WHERE id = $1 LIMIT 1',
      [storeId]
    );
    return result.rows[0] || null;
  },

  async findProductsByStoreId(storeId, activeOnly = false) {
    const whereClause = activeOnly
      ? 'WHERE store_id = $1 AND is_active = TRUE'
      : 'WHERE store_id = $1';
    const result = await dbQuery(
      `SELECT id, store_id, category_id, title, description, price, file_format,
              file_size_mb, file_key, preview_urls, is_active, created_at
       FROM products ${whereClause} ORDER BY created_at DESC`,
      [storeId]
    );
    return result.rows;
  },

  async countActivePromos(storeId) {
    const result = await dbQuery(
      "SELECT COUNT(*)::int AS cnt FROM priority_subscriptions WHERE store_id = $1 AND status = 'ACTIVE' AND end_date > NOW()",
      [storeId]
    );
    return result.rows[0]?.cnt ?? 0;
  },

  async existsByUserId(userId) {
    const result = await dbQuery(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    return Boolean(result.rows[0]);
  },

  async createStoreAndUpgradeUser({ id, userId, name, slug, description, logoUrl, bankInfo }) {
    return withTransaction(async (client) => {
      const insertRes = await client.query(
        `INSERT INTO stores (id, user_id, name, slug, description, logo_url, bank_info, balance)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 0)
         RETURNING id, user_id, name, slug, description, logo_url, bank_info, balance`,
        [id, userId, name, slug, description, logoUrl, JSON.stringify(bankInfo)]
      );
      await client.query(
        "UPDATE users SET role = 'SELLER' WHERE id = $1 AND role = 'BUYER'",
        [userId]
      );
      return insertRes.rows[0];
    });
  },
};
