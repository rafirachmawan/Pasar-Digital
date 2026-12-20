import { query as dbQuery } from '../../core/db.js';

export const entitlementRepository = {
  async findByUserId(userId) {
    const result = await dbQuery(
      `SELECT ue.id, ue.user_id, ue.product_id, ue.order_id, ue.granted_at,
              p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.story_content
       FROM user_entitlements ue
       JOIN products p ON p.id = ue.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE ue.user_id = $1
       ORDER BY ue.granted_at DESC`,
      [userId]
    );
    return result.rows;
  },

  async findEntitledProduct(userId, productId) {
    const result = await dbQuery(
      `SELECT p.id, p.title, p.file_format, p.file_size_mb, p.file_key
       FROM user_entitlements ue
       JOIN products p ON p.id = ue.product_id
       WHERE ue.user_id = $1 AND ue.product_id = $2
       LIMIT 1`,
      [userId, productId]
    );
    return result.rows[0] || null;
  },
};
