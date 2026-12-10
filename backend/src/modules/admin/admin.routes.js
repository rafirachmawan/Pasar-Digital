import { query as dbQuery, withTransaction } from '../../core/db.js';
import { requireAdmin, signJwt } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';

export function registerAdminRoutes(router) {
  router.post('/api/admin/login', async ({ body, res }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const passcode = String(body.passcode || '');
    const expectedPasscode = process.env.ADMIN_PASSCODE || 'admin123';

    if (!email || passcode !== expectedPasscode) {
      sendError(res, 401, 'Email atau passcode Super Admin salah', 'INVALID_CREDENTIALS');
      return;
    }

    const result = await dbQuery(
      "SELECT id, google_id, email, name, avatar_url, role FROM users WHERE LOWER(email) = $1 AND role = 'ADMIN' LIMIT 1",
      [email]
    );
    const admin = result.rows[0];
    if (!admin) {
      sendError(res, 403, 'Akun tidak memiliki hak akses Super Admin', 'ADMIN_REQUIRED');
      return;
    }

    sendSuccess(res, 200, 'Login Super Admin berhasil', {
      token: signJwt(admin),
      user: admin,
    });
  });

  router.get('/api/admin/overview', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const [users, stores, products, pendingWd, orders] = await Promise.all([
      dbQuery('SELECT COUNT(*)::int AS cnt FROM users'),
      dbQuery('SELECT COUNT(*)::int AS cnt FROM stores'),
      dbQuery(
        'SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active)::int AS active FROM products'
      ),
      dbQuery(
        "SELECT COUNT(*)::int AS cnt, COALESCE(SUM(amount), 0)::bigint AS total_amount FROM wallet_transactions WHERE type = 'WITHDRAW' AND status = 'PENDING_WITHDRAW'"
      ),
      dbQuery(
        "SELECT COUNT(*)::int AS cnt, COALESCE(SUM(amount), 0)::bigint AS gmv FROM orders WHERE status = 'PAID'"
      ),
    ]);

    sendSuccess(res, 200, 'Ringkasan admin berhasil diambil', {
      total_users: users.rows[0].cnt,
      total_stores: stores.rows[0].cnt,
      total_products: products.rows[0].total,
      active_products: products.rows[0].active,
      pending_withdraw_count: pendingWd.rows[0].cnt,
      pending_withdraw_amount: pendingWd.rows[0].total_amount,
      total_paid_orders: orders.rows[0].cnt,
      total_gmv: orders.rows[0].gmv,
    });
  });

  // --- Approval Withdraw ---
  router.get('/api/admin/withdraws', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      `SELECT wt.id, wt.store_id, s.name AS store_name, s.bank_info,
              wt.amount, wt.description, wt.status, wt.transfer_proof, wt.created_at
       FROM wallet_transactions wt
       JOIN stores s ON s.id = wt.store_id
       WHERE wt.type = 'WITHDRAW'
       ORDER BY wt.created_at DESC`
    );
    sendSuccess(res, 200, 'Daftar permintaan withdraw berhasil diambil', result.rows);
  });

  router.post('/api/admin/withdraws/:id/approve', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const proof = String(body.transfer_proof || 'TRF-MANUAL-OK').trim();
    const result = await dbQuery(
      `UPDATE wallet_transactions
       SET status = 'COMPLETED', transfer_proof = $1
       WHERE id = $2 AND type = 'WITHDRAW' AND status = 'PENDING_WITHDRAW'
       RETURNING id, store_id, type, amount, description, status, transfer_proof, created_at`,
      [proof, params.id]
    );

    if (!result.rows[0]) {
      sendError(res, 400, 'Withdraw tidak ditemukan atau sudah diproses', 'ALREADY_PROCESSED');
      return;
    }
    sendSuccess(res, 200, 'Withdraw disetujui dan ditandai COMPLETED', result.rows[0]);
  });

  router.post('/api/admin/withdraws/:id/reject', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await withTransaction(async (client) => {
      const txRes = await client.query(
        `UPDATE wallet_transactions
         SET status = 'REJECTED'
         WHERE id = $1 AND type = 'WITHDRAW' AND status = 'PENDING_WITHDRAW'
         RETURNING id, store_id, type, amount, description, status, created_at`,
        [params.id]
      );
      const tx = txRes.rows[0];
      if (!tx) return null;

      await client.query(
        'UPDATE stores SET balance = balance + $1 WHERE id = $2',
        [tx.amount, tx.store_id]
      );
      return tx;
    });

    if (!result) {
      sendError(res, 400, 'Withdraw tidak ditemukan atau sudah diproses', 'ALREADY_PROCESSED');
      return;
    }
    sendSuccess(res, 200, 'Withdraw ditolak dan saldo dikembalikan ke toko', result);
  });

  // --- Kelola Kategori ---
  router.get('/api/admin/categories', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      "SELECT id, name FROM categories ORDER BY CASE WHEN id = 'all' THEN 0 ELSE 1 END, name ASC"
    );
    sendSuccess(res, 200, 'Daftar kategori berhasil diambil', result.rows);
  });

  router.post('/api/admin/categories', async ({ req, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const name = String(body.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Nama kategori wajib diisi', 'VALIDATION_ERROR');
      return;
    }
    const id = String(body.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const existing = await dbQuery('SELECT id FROM categories WHERE id = $1 LIMIT 1', [id]);
    if (existing.rows[0]) {
      sendError(res, 400, 'ID kategori sudah ada', 'CATEGORY_EXISTS');
      return;
    }

    const result = await dbQuery(
      'INSERT INTO categories (id, name) VALUES ($1, $2) RETURNING id, name',
      [id, name]
    );
    sendSuccess(res, 201, 'Kategori berhasil ditambahkan', result.rows[0]);
  });

  router.delete('/api/admin/categories/:id', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    if (params.id === 'all') {
      sendError(res, 400, 'Kategori "Semua" tidak dapat dihapus', 'FORBIDDEN');
      return;
    }
    const result = await dbQuery(
      'DELETE FROM categories WHERE id = $1 RETURNING id, name',
      [params.id]
    );
    if (!result.rows[0]) {
      sendError(res, 404, 'Kategori tidak ditemukan', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, 200, 'Kategori berhasil dihapus', result.rows[0]);
  });

  // --- Moderasi Produk ---
  router.get('/api/admin/products', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      `SELECT p.id, p.store_id, s.name AS store_name, p.category_id,
              p.title, p.price, p.file_format, p.is_active
       FROM products p
       JOIN stores s ON s.id = p.store_id
       ORDER BY p.created_at DESC`
    );
    sendSuccess(res, 200, 'Daftar produk moderasi berhasil diambil', result.rows);
  });

  router.post('/api/admin/products/:id/toggle', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      `UPDATE products
       SET is_active = NOT is_active
       WHERE id = $1
       RETURNING id, store_id, category_id, title, price, file_format, is_active`,
      [params.id]
    );
    const product = result.rows[0];
    if (!product) {
      sendError(res, 404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
      return;
    }
    sendSuccess(
      res,
      200,
      product.is_active ? 'Produk diaktifkan kembali' : 'Produk dinonaktifkan',
      product
    );
  });

  // --- Paket Harga Toko Prioritas ---
  router.get('/api/admin/priority-packages', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      'SELECT id, name, duration_days, price, description FROM priority_packages ORDER BY duration_days ASC'
    );
    sendSuccess(res, 200, 'Daftar paket prioritas berhasil diambil', result.rows);
  });

  router.post('/api/admin/priority-packages/:id', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      `UPDATE priority_packages
       SET name = COALESCE($1, name),
           price = COALESCE($2, price),
           duration_days = COALESCE($3, duration_days),
           description = COALESCE($4, description)
       WHERE id = $5
       RETURNING id, name, duration_days, price, description`,
      [
        body.name !== undefined ? String(body.name).trim() : null,
        body.price !== undefined ? Number(body.price) : null,
        body.duration_days !== undefined ? Number(body.duration_days) : null,
        body.description !== undefined ? String(body.description).trim() : null,
        params.id,
      ]
    );
    if (!result.rows[0]) {
      sendError(res, 404, 'Paket tidak ditemukan', 'PACKAGE_NOT_FOUND');
      return;
    }
    sendSuccess(res, 200, 'Paket prioritas berhasil diperbarui', result.rows[0]);
  });

  // --- Kelola Versi .apk ---
  router.get('/api/admin/app-version', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      'SELECT id, version_code, latest_version, apk_url, is_force_update, changelog FROM app_versions ORDER BY updated_at DESC LIMIT 1'
    );
    sendSuccess(res, 200, 'Konfigurasi versi aplikasi berhasil diambil', result.rows[0]);
  });

  router.post('/api/admin/app-version', async ({ req, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const result = await dbQuery(
      `UPDATE app_versions
       SET version_code = COALESCE($1, version_code),
           latest_version = COALESCE($2, latest_version),
           apk_url = COALESCE($3, apk_url),
           is_force_update = COALESCE($4, is_force_update),
           changelog = COALESCE($5, changelog),
           updated_at = NOW()
       WHERE id = 'ver_1'
       RETURNING id, version_code, latest_version, apk_url, is_force_update, changelog`,
      [
        body.version_code !== undefined ? Number(body.version_code) : null,
        body.latest_version !== undefined ? String(body.latest_version).trim() : null,
        body.apk_url !== undefined ? String(body.apk_url).trim() : null,
        body.is_force_update !== undefined ? Boolean(body.is_force_update) : null,
        body.changelog !== undefined ? String(body.changelog).trim() : null,
      ]
    );
    sendSuccess(res, 200, 'Versi .apk terbaru berhasil diperbarui', result.rows[0]);
  });
}
