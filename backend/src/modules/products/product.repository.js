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
              s.name AS store_name, s.slug AS store_slug, s.logo_url AS store_logo
       FROM products p
       JOIN stores s ON s.id = p.store_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1
       LIMIT 1`,
      [id]
    );
    return res.rows[0] || null;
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
