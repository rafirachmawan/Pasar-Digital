import { query as dbQuery } from '../../core/db.js';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { uploadObject } from '../../core/storage.js';

export function registerProductRoutes(router) {
  router.get('/api/products', async ({ query, res }) => {
    const storeId = query.store_id;
    const params = [];
    let where = 'WHERE p.is_active = TRUE';
    if (storeId) {
      params.push(storeId);
      where += ' AND p.store_id = $1';
    }

    const result = await dbQuery(
      `SELECT p.id, p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls, p.is_active, p.created_at
       FROM products p
       JOIN stores s ON s.id = p.store_id
       ${where}
       ORDER BY p.created_at DESC`,
      params
    );

    sendSuccess(res, 200, 'Daftar produk berhasil diambil', result.rows);
  });

  router.get('/api/products/:id', async ({ params, res }) => {
    const result = await dbQuery(
      `SELECT p.id, p.store_id, p.category_id, c.name AS category_name,
              p.title, p.description, p.price, p.file_format, p.file_size_mb,
              p.file_key, p.preview_urls, p.is_active, p.created_at,
              s.name AS store_name, s.slug AS store_slug, s.logo_url AS store_logo
       FROM products p
       JOIN stores s ON s.id = p.store_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1
       LIMIT 1`,
      [params.id]
    );

    const row = result.rows[0];
    if (!row) {
      sendError(res, 404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
      return;
    }

    sendSuccess(res, 200, 'Detail produk berhasil diambil', {
      id: row.id,
      store_id: row.store_id,
      store_name: row.store_name,
      store_logo: row.store_logo,
      category_id: row.category_id,
      category_name: row.category_name || row.category_id,
      title: row.title,
      description: row.description,
      price: row.price,
      file_format: row.file_format,
      file_size_mb: row.file_size_mb,
      file_key: row.file_key,
      preview_urls: row.preview_urls,
      is_active: row.is_active,
      created_at: row.created_at,
      store: {
        id: row.store_id,
        name: row.store_name,
        slug: row.store_slug,
        logo_url: row.store_logo,
      },
    });
  });

  router.post('/api/products', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const storeRes = await dbQuery(
      'SELECT id, name, logo_url FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const store = storeRes.rows[0];
    if (!store) {
      sendError(res, 403, 'Anda harus membuka toko terlebih dahulu', 'STORE_REQUIRED');
      return;
    }

    const { title, description, price, category_id, file_format, file_size_mb } = body;
    if (!title || !price || !category_id || !file_format) {
      sendError(res, 400, 'Judul, harga, kategori, dan format file wajib diisi', 'VALIDATION_ERROR');
      return;
    }

    const id = `prod_${Date.now()}`;
    const formatUpper = String(file_format).toUpperCase();
    const fileKey = `stores/${store.id}/${id}.${formatUpper.toLowerCase()}`;
    const previewUrls = [`https://picsum.photos/seed/${id}/800/600`];

    // Upload initial asset object to Neon Object Storage
    await uploadObject(
      fileKey,
      `Pasar Digital Product Asset\nTitle: ${String(title).trim()}\nFormat: ${formatUpper}\n`,
      'text/plain; charset=utf-8'
    );

    const insertRes = await dbQuery(
      `INSERT INTO products (id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls, is_active, created_at`,
      [
        id,
        store.id,
        category_id,
        String(title).trim(),
        String(description || '').trim(),
        Number(price),
        formatUpper,
        Number(file_size_mb || 4.2),
        fileKey,
        JSON.stringify(previewUrls),
      ]
    );

    sendSuccess(res, 201, 'Produk digital berhasil diunggah', {
      ...insertRes.rows[0],
      store_name: store.name,
      store_logo: store.logo_url,
    });
  });
}
