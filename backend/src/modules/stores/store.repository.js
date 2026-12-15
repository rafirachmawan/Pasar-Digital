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

  async findSalesByStoreId(storeId) {
    const result = await dbQuery(
      `SELECT o.id, o.product_id, p.title AS product_title, p.file_format,
              o.amount, o.payment_method, o.status, o.created_at, o.paid_at,
              u.name AS buyer_name, u.email AS buyer_email
       FROM orders o
       JOIN products p ON p.id = o.product_id
       JOIN users u ON u.id = o.buyer_id
       WHERE o.store_id = $1
       ORDER BY o.created_at DESC
       LIMIT 50`,
      [storeId]
    );
    return result.rows;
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

  async updateStoreByUserId(userId, { name, description, bankInfo }) {
    const result = await dbQuery(
      `UPDATE stores
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           bank_info = COALESCE($3::jsonb, bank_info)
       WHERE user_id = $4
       RETURNING id, user_id, name, slug, description, logo_url, bank_info, balance`,
      [name, description, bankInfo ? JSON.stringify(bankInfo) : null, userId]
    );
    return result.rows[0] || null;
  },
};
