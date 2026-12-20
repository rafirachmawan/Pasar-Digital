import { query } from '../../core/db.js';

export const homeRepository = {
  async getActiveBanners() {
    const res = await query(
      `SELECT ps.id, ps.store_id, s.name AS store_name, ps.title, ps.banner_url,
              ps.target_product_id, ps.start_date, ps.end_date, ps.status
       FROM priority_subscriptions ps
       JOIN stores s ON s.id = ps.store_id
       WHERE ps.status = 'ACTIVE' AND ps.end_date > NOW()
       ORDER BY ps.start_date DESC`
    );
    return res.rows;
  },

  async getCategories() {
    const res = await query(
      "SELECT id, name FROM categories ORDER BY CASE WHEN id = 'all' THEN 0 ELSE 1 END, name ASC"
    );
    return res.rows;
  },

  async searchProducts({
    search,
    category,
    sort = 'popular',
    limit = 12,
    offset = 0,
  }) {
    const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 50);
    const safeOffset = Math.max(Number(offset) || 0, 0);
    const conditions = ['p.is_active = TRUE'];
    const params = [];

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`p.category_id = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(LOWER(p.title) LIKE $${idx} OR LOWER(p.description) LIKE $${idx} OR LOWER(p.file_format) LIKE $${idx})`
      );
    }

    let orderBy =
      "(SELECT COUNT(*) FROM orders o WHERE o.product_id = p.id AND o.status = 'PAID') DESC, p.created_at DESC";
    if (sort === 'newest') {
      orderBy = 'p.created_at DESC';
    } else if (sort === 'price_asc') {
      orderBy = 'p.price ASC, p.created_at DESC';
    } else if (sort === 'price_desc') {
      orderBy = 'p.price DESC, p.created_at DESC';
    }

    params.push(safeLimit + 1);
    const limitIdx = params.length;
    params.push(safeOffset);
    const offsetIdx = params.length;

    const res = await query(
      `SELECT p.id, p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.original_price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active,
              p.affiliate_enabled, p.affiliate_commission_pct,
              (p.story_content IS NOT NULL AND LENGTH(TRIM(p.story_content)) > 0) AS has_story,
              p.created_at,
              (SELECT COUNT(*)::int FROM orders o WHERE o.product_id = p.id AND o.status = 'PAID') AS sold_count,
              (SELECT ROUND(AVG(pr.rating)::numeric, 1)::float FROM product_reviews pr WHERE pr.product_id = p.id) AS rating_avg,
              (SELECT COUNT(*)::int FROM product_reviews pr WHERE pr.product_id = p.id) AS review_count
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ${orderBy}
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    );
    const hasMore = res.rows.length > safeLimit;
    return {
      items: res.rows.slice(0, safeLimit),
      has_more: hasMore,
      limit: safeLimit,
      offset: safeOffset,
    };
  },
};
