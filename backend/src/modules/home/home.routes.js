import { query as dbQuery } from '../../core/db.js';
import { sendSuccess } from '../../core/response.js';

export function registerHomeRoutes(router) {
  router.get('/api/home', async ({ query, res }) => {
    const search = (query.q || '').trim().toLowerCase();
    const category = (query.category || 'all').trim().toLowerCase();

    const bannersRes = await dbQuery(
      `SELECT ps.id, ps.store_id, s.name AS store_name, ps.title, ps.banner_url,
              ps.target_product_id, ps.start_date, ps.end_date, ps.status
       FROM priority_subscriptions ps
       JOIN stores s ON s.id = ps.store_id
       WHERE ps.status = 'ACTIVE' AND ps.end_date > NOW()
       ORDER BY ps.start_date DESC`
    );

    const categoriesRes = await dbQuery(
      'SELECT id, name FROM categories ORDER BY CASE WHEN id = \'all\' THEN 0 ELSE 1 END, name ASC'
    );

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

    const productsRes = await dbQuery(
      `SELECT p.id, p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active, p.created_at
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.created_at DESC`,
      params
    );

    sendSuccess(res, 200, 'Data beranda berhasil diambil', {
      banners: bannersRes.rows,
      categories: categoriesRes.rows,
      products: productsRes.rows,
    });
  });
}
