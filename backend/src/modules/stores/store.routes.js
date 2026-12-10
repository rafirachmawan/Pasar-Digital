import { query as dbQuery, withTransaction } from '../../core/db.js';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';

export function registerStoreRoutes(router) {
  router.get('/api/stores/me/dashboard', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const storeRes = await dbQuery(
      'SELECT id, user_id, name, slug, description, logo_url, bank_info, balance FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const store = storeRes.rows[0];
    if (!store) {
      sendError(res, 404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
      return;
    }

    const productsRes = await dbQuery(
      `SELECT id, store_id, category_id, title, description, price, file_format,
              file_size_mb, file_key, preview_urls, is_active, created_at
       FROM products WHERE store_id = $1 ORDER BY created_at DESC`,
      [store.id]
    );

    const promosRes = await dbQuery(
      "SELECT COUNT(*)::int AS cnt FROM priority_subscriptions WHERE store_id = $1 AND status = 'ACTIVE' AND end_date > NOW()",
      [store.id]
    );

    sendSuccess(res, 200, 'Dashboard toko berhasil diambil', {
      store,
      total_products: productsRes.rows.length,
      active_promos: promosRes.rows[0]?.cnt ?? 0,
      products: productsRes.rows.map((p) => ({
        ...p,
        store_name: store.name,
        store_logo: store.logo_url,
      })),
    });
  });

  router.get('/api/stores/:id', async ({ params, res }) => {
    const storeRes = await dbQuery(
      'SELECT id, name, slug, description, logo_url FROM stores WHERE id = $1 LIMIT 1',
      [params.id]
    );
    const store = storeRes.rows[0];
    if (!store) {
      sendError(res, 404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
      return;
    }

    const productsRes = await dbQuery(
      `SELECT id, store_id, category_id, title, description, price, file_format,
              file_size_mb, file_key, preview_urls, is_active, created_at
       FROM products WHERE store_id = $1 AND is_active = TRUE ORDER BY created_at DESC`,
      [store.id]
    );

    sendSuccess(res, 200, 'Profil toko berhasil diambil', {
      store,
      products: productsRes.rows.map((p) => ({
        ...p,
        store_name: store.name,
        store_logo: store.logo_url,
      })),
    });
  });

  router.post('/api/stores', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const existing = await dbQuery(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    if (existing.rows[0]) {
      sendError(res, 400, 'Akun Anda sudah memiliki toko', 'STORE_ALREADY_EXISTS');
      return;
    }

    const { name, description, bank_name, account_number, account_holder } = body;
    if (!name || !bank_name || !account_number || !account_holder) {
      sendError(res, 400, 'Nama toko dan data rekening bank wajib diisi', 'VALIDATION_ERROR');
      return;
    }

    const baseSlug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug || 'toko'}-${Date.now().toString().slice(-4)}`;
    const storeId = `store_${Date.now()}`;
    const logoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;
    const bankInfo = { bank_name, account_number, account_holder };

    const newStore = await withTransaction(async (client) => {
      const insertRes = await client.query(
        `INSERT INTO stores (id, user_id, name, slug, description, logo_url, bank_info, balance)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 0)
         RETURNING id, user_id, name, slug, description, logo_url, bank_info, balance`,
        [storeId, user.id, String(name).trim(), slug, String(description || '').trim(), logoUrl, JSON.stringify(bankInfo)]
      );
      await client.query("UPDATE users SET role = 'SELLER' WHERE id = $1 AND role = 'BUYER'", [
        user.id,
      ]);
      return insertRes.rows[0];
    });

    sendSuccess(res, 201, 'Toko berhasil dibuat', newStore);
  });
}
