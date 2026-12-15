import { query as dbQuery } from '../../core/db.js';

export const wishlistRepository = {
  async findByUserId(userId) {
    const res = await dbQuery(
      `SELECT p.id, p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active, p.created_at,
              (SELECT COUNT(*)::int FROM orders o WHERE o.product_id = p.id AND o.status = 'PAID') AS sold_count,
              (SELECT ROUND(AVG(pr.rating)::numeric, 1)::float FROM product_reviews pr WHERE pr.product_id = p.id) AS rating_avg,
              (SELECT COUNT(*)::int FROM product_reviews pr WHERE pr.product_id = p.id) AS review_count
       FROM user_wishlists uw
       JOIN products p ON p.id = uw.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE uw.user_id = $1 AND p.is_active = TRUE
       ORDER BY uw.created_at DESC`,
      [userId]
    );
    return res.rows;
  },

  async exists(userId, productId) {
    const res = await dbQuery(
      'SELECT id FROM user_wishlists WHERE user_id = $1 AND product_id = $2 LIMIT 1',
      [userId, productId]
    );
    return Boolean(res.rows[0]);
  },

  async add(id, userId, productId) {
    await dbQuery(
      `INSERT INTO user_wishlists (id, user_id, product_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [id, userId, productId]
    );
  },

  async remove(userId, productId) {
    await dbQuery(
      'DELETE FROM user_wishlists WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );
  },
};
