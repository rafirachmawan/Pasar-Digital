import { query } from '../../core/db.js';

export const productRepository = {
  async findAll(storeId) {
    const params = [];
    let where = 'WHERE p.is_active = TRUE';
    if (storeId) {
      params.push(storeId);
      where += ' AND p.store_id = $1';
    }

    const res = await query(
      `SELECT p.id, p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active, p.created_at
       FROM products p
       JOIN stores s ON s.id = p.store_id
       ${where}
       ORDER BY p.created_at DESC`,
      params
    );
    return res.rows;
  },

  async findById(id) {
    const res = await query(
      `SELECT p.id, p.store_id, p.category_id, c.name AS category_name,
              p.title, p.description, p.price, p.file_format, p.file_size_mb,
              p.file_key, p.preview_urls, p.is_active, p.created_at,
              s.name AS store_name, s.slug AS store_slug, s.logo_url AS store_logo,
              (SELECT COUNT(*)::int FROM orders o WHERE o.product_id = p.id AND o.status = 'PAID') AS sold_count,
              (SELECT ROUND(AVG(pr.rating)::numeric, 1)::float FROM product_reviews pr WHERE pr.product_id = p.id) AS rating_avg,
              (SELECT COUNT(*)::int FROM product_reviews pr WHERE pr.product_id = p.id) AS review_count
       FROM products p
       JOIN stores s ON s.id = p.store_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1
       LIMIT 1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async updateByIdAndStore(productId, storeId, fields) {
    const res = await query(
      `UPDATE products
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           category_id = COALESCE($4, category_id),
           is_active = COALESCE($5, is_active)
       WHERE id = $6 AND store_id = $7
       RETURNING id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls, is_active, created_at`,
      [
        fields.title,
        fields.description,
        fields.price,
        fields.categoryId,
        fields.isActive,
        productId,
        storeId,
      ]
    );
    return res.rows[0] || null;
  },

  async countOrdersForProduct(productId) {
    const res = await query(
      'SELECT COUNT(*)::int AS cnt FROM orders WHERE product_id = $1',
      [productId]
    );
    return res.rows[0]?.cnt ?? 0;
  },

  async deleteByIdAndStore(productId, storeId) {
    const res = await query(
      'DELETE FROM products WHERE id = $1 AND store_id = $2 RETURNING id',
      [productId, storeId]
    );
    return res.rows[0] || null;
  },

  async findReviewsByProductId(productId) {
    const res = await query(
      `SELECT pr.id, pr.product_id, pr.user_id, pr.rating, pr.comment, pr.created_at,
              u.name AS user_name, u.avatar_url AS user_avatar
       FROM product_reviews pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.product_id = $1
       ORDER BY pr.created_at DESC`,
      [productId]
    );
    return res.rows;
  },

  async hasEntitlement(userId, productId) {
    const res = await query(
      'SELECT id FROM user_entitlements WHERE user_id = $1 AND product_id = $2 LIMIT 1',
      [userId, productId]
    );
    return Boolean(res.rows[0]);
  },

  async upsertReview({ id, productId, userId, rating, comment }) {
    const res = await query(
      `INSERT INTO product_reviews (id, product_id, user_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()
       RETURNING id, product_id, user_id, rating, comment, created_at`,
      [id, productId, userId, rating, comment]
    );
    return res.rows[0];
  },

  async findStoreByUserId(userId) {
    const res = await query(
      'SELECT id, name, logo_url FROM stores WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    return res.rows[0] || null;
  },

  async create(data) {
    const res = await query(
      `INSERT INTO products (id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls, is_active, created_at`,
      [
        data.id,
        data.storeId,
        data.categoryId,
        data.title,
        data.description,
        data.price,
        data.fileFormat,
        data.fileSizeMb,
        data.fileKey,
        JSON.stringify(data.previewUrls),
      ]
    );
    return res.rows[0];
  },
};
