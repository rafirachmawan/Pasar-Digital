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
              p.category_id, p.title, p.description, p.price, p.original_price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active,
              p.affiliate_enabled, p.affiliate_commission_pct,
              (p.story_content IS NOT NULL AND LENGTH(TRIM(p.story_content)) > 0) AS has_story,
              p.created_at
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
              p.title, p.description, p.price, p.original_price, p.file_format, p.file_size_mb,
              p.file_key, p.preview_urls, p.is_active,
              p.affiliate_enabled, p.affiliate_commission_pct,
              (p.story_content IS NOT NULL AND LENGTH(TRIM(p.story_content)) > 0) AS has_story,
              p.created_at,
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
           original_price = CASE WHEN $10::boolean THEN $11::bigint ELSE original_price END,
           category_id = COALESCE($4, category_id),
           is_active = COALESCE($5, is_active),
           affiliate_enabled = COALESCE($6, affiliate_enabled),
           affiliate_commission_pct = COALESCE($7, affiliate_commission_pct),
           story_content = CASE WHEN $12::boolean THEN $13::text ELSE story_content END,
           file_key = COALESCE($14, file_key),
           file_size_mb = COALESCE($15, file_size_mb),
           file_format = COALESCE($16, file_format),
           preview_urls = CASE WHEN $17::boolean THEN $18::jsonb ELSE preview_urls END
       WHERE id = $8 AND store_id = $9
       RETURNING id, store_id, category_id, title, description, price, original_price, file_format, file_size_mb, file_key, preview_urls, is_active, affiliate_enabled, affiliate_commission_pct, story_content, created_at`,
      [
        fields.title,
        fields.description,
        fields.price,
        fields.categoryId,
        fields.isActive,
        fields.affiliateEnabled,
        fields.affiliateCommissionPct,
        productId,
        storeId,
        Boolean(fields.hasOriginalPrice),
        fields.originalPrice ?? null,
        Boolean(fields.hasStoryContent),
        fields.storyContent ?? null,
        fields.fileKey ?? null,
        fields.fileSizeMb ?? null,
        fields.fileFormat ?? null,
        Boolean(fields.hasPreviewUrls),
        fields.hasPreviewUrls ? JSON.stringify(fields.previewUrls || []) : null,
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
      `SELECT pr.id, pr.product_id, pr.user_id, pr.rating, pr.comment,
              pr.photo_urls, pr.seller_reply, pr.seller_replied_at, pr.created_at,
              u.name AS user_name, u.avatar_url AS user_avatar
       FROM product_reviews pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.product_id = $1
       ORDER BY pr.created_at DESC`,
      [productId]
    );
    return res.rows;
  },

  async findReviewById(reviewId) {
    const res = await query(
      `SELECT pr.id, pr.product_id, pr.user_id, p.store_id, p.title AS product_title, s.user_id AS seller_user_id, s.name AS store_name
       FROM product_reviews pr
       JOIN products p ON p.id = pr.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE pr.id = $1
       LIMIT 1`,
      [reviewId]
    );
    return res.rows[0] || null;
  },

  async replyToReview(reviewId, replyText) {
    const res = await query(
      `UPDATE product_reviews
       SET seller_reply = $2, seller_replied_at = NOW()
       WHERE id = $1
       RETURNING id, product_id, user_id, rating, comment, photo_urls, seller_reply, seller_replied_at, created_at`,
      [reviewId, replyText]
    );
    return res.rows[0] || null;
  },

  async upsertReview({ id, productId, userId, rating, comment, photoUrls = [] }) {
    const res = await query(
      `INSERT INTO product_reviews (id, product_id, user_id, rating, comment, photo_urls)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating,
                     comment = EXCLUDED.comment,
                     photo_urls = EXCLUDED.photo_urls,
                     created_at = NOW()
       RETURNING id, product_id, user_id, rating, comment, photo_urls, seller_reply, seller_replied_at, created_at`,
      [id, productId, userId, rating, comment, JSON.stringify(photoUrls)]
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
      `INSERT INTO products (
         id, store_id, category_id, title, description, price, original_price, file_format,
         file_size_mb, file_key, preview_urls, affiliate_enabled, affiliate_commission_pct, story_content
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14)
       RETURNING id, store_id, category_id, title, description, price, original_price, file_format,
                 file_size_mb, file_key, preview_urls, is_active,
                 affiliate_enabled, affiliate_commission_pct, story_content, created_at`,
      [
        data.id,
        data.storeId,
        data.categoryId,
        data.title,
        data.description,
        data.price,
        data.originalPrice ?? null,
        data.fileFormat,
        data.fileSizeMb,
        data.fileKey,
        JSON.stringify(data.previewUrls),
        Boolean(data.affiliateEnabled),
        Number(data.affiliateCommissionPct || 0),
        data.storyContent || null,
      ]
    );
    return res.rows[0];
  },
};
