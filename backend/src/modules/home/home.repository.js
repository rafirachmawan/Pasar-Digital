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

  async searchProducts({ search, category }) {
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

    const res = await query(
      `SELECT p.id, p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active, p.created_at
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.created_at DESC`,
      params
    );
    return res.rows;
  },
};
