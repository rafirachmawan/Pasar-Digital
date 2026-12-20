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
      ? 'WHERE p.store_id = $1 AND p.is_active = TRUE'
      : 'WHERE p.store_id = $1';
    const result = await dbQuery(
      `SELECT p.id, p.store_id, p.category_id, p.title, p.description, p.price, p.original_price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active,
              p.affiliate_enabled, p.affiliate_commission_pct,
              ${activeOnly ? '(p.story_content IS NOT NULL AND LENGTH(TRIM(p.story_content)) > 0) AS has_story' : 'p.story_content'},
              p.created_at,
              (SELECT COUNT(*)::int FROM orders o WHERE o.product_id = p.id AND o.status = 'PAID') AS sold_count,
              (SELECT ROUND(AVG(pr.rating)::numeric, 1)::float FROM product_reviews pr WHERE pr.product_id = p.id) AS rating_avg,
              (SELECT COUNT(*)::int FROM product_reviews pr WHERE pr.product_id = p.id) AS review_count
       FROM products p ${whereClause} ORDER BY p.created_at DESC`,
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

  async getFollowerStats(storeId, viewerUserId = null) {
    const countRes = await dbQuery(
      'SELECT COUNT(*)::int AS cnt FROM store_followers WHERE store_id = $1',
      [storeId]
    );
    let isFollowing = false;
    if (viewerUserId) {
      const fRes = await dbQuery(
        'SELECT id FROM store_followers WHERE store_id = $1 AND user_id = $2 LIMIT 1',
        [storeId, viewerUserId]
      );
      isFollowing = Boolean(fRes.rows[0]);
    }
    return {
      follower_count: countRes.rows[0]?.cnt ?? 0,
      is_following: isFollowing,
    };
  },

  async toggleFollow(storeId, userId) {
    const existing = await dbQuery(
      'SELECT id FROM store_followers WHERE store_id = $1 AND user_id = $2 LIMIT 1',
      [storeId, userId]
    );
    if (existing.rows[0]) {
      await dbQuery('DELETE FROM store_followers WHERE id = $1', [
        existing.rows[0].id,
      ]);
      const stats = await this.getFollowerStats(storeId, userId);
      return { following: false, ...stats };
    }
    await dbQuery(
      'INSERT INTO store_followers (id, store_id, user_id) VALUES ($1, $2, $3)',
      [`fol_${Date.now()}`, storeId, userId]
    );
    const stats = await this.getFollowerStats(storeId, userId);
    return { following: true, ...stats };
  },

  async findFollowerUserIds(storeId) {
    const res = await dbQuery(
      'SELECT user_id FROM store_followers WHERE store_id = $1',
      [storeId]
    );
    return res.rows.map((r) => r.user_id);
  },
};
