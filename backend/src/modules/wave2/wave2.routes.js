import { requireAdmin, requireAuth } from '../../core/auth_middleware.js';
import { query as dbQuery } from '../../core/db.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { refreshPublicImageUrl, refreshPublicImageUrls } from '../../core/storage.js';
import { notificationRepository } from '../notifications/notification.repository.js';

function normalizeDays(raw) {
  const n = Number(raw || 7);
  return n === 30 ? 30 : 7;
}

async function buildDailyAnalytics({ storeId = null, days = 7 }) {
  const numDays = normalizeDays(days);
  const params = [numDays - 1];
  const storeFilter = storeId ? `AND o.store_id = $2` : '';
  if (storeId) params.push(storeId);

  const seriesRes = await dbQuery(
    `WITH days AS (
       SELECT generate_series(
         CURRENT_DATE - ($1::int * INTERVAL '1 day'),
         CURRENT_DATE,
         '1 day'
       )::date AS day
     )
     SELECT
       TO_CHAR(d.day, 'YYYY-MM-DD') AS date,
       COALESCE(SUM(o.amount), 0)::bigint AS revenue,
       COUNT(o.id)::int AS orders
     FROM days d
     LEFT JOIN orders o
       ON o.status = 'PAID'
       AND DATE(COALESCE(o.paid_at, o.created_at)) = d.day
       ${storeFilter}
     GROUP BY d.day
     ORDER BY d.day ASC`,
    params
  );

  const topParams = [numDays];
  const topStoreFilter = storeId ? `AND o.store_id = $2` : '';
  if (storeId) topParams.push(storeId);

  const topRes = await dbQuery(
    `SELECT
       p.id,
       p.title,
       s.name AS store_name,
       COUNT(o.id)::int AS sold_count,
       COALESCE(SUM(o.amount), 0)::bigint AS revenue
     FROM orders o
     JOIN products p ON p.id = o.product_id
     JOIN stores s ON s.id = o.store_id
     WHERE o.status = 'PAID'
       AND COALESCE(o.paid_at, o.created_at) >= NOW() - ($1::int * INTERVAL '1 day')
       ${topStoreFilter}
     GROUP BY p.id, p.title, s.name
     ORDER BY revenue DESC, sold_count DESC
     LIMIT 5`,
    topParams
  );

  const daily = seriesRes.rows.map((r) => ({
    date: r.date,
    revenue: Number(r.revenue || 0),
    orders: Number(r.orders || 0),
  }));

  const totalRevenue = daily.reduce((sum, d) => sum + d.revenue, 0);
  const totalOrders = daily.reduce((sum, d) => sum + d.orders, 0);

  return {
    days: numDays,
    total_revenue: totalRevenue,
    total_orders: totalOrders,
    daily,
    top_products: topRes.rows.map((p) => ({
      id: p.id,
      title: p.title,
      store_name: p.store_name,
      sold_count: Number(p.sold_count || 0),
      revenue: Number(p.revenue || 0),
    })),
  };
}

export function registerWave2Routes(router) {
  // --- 1. Sales Analytics (Seller & Super Admin) ---
  router.get('/api/stores/me/analytics', async ({ req, query, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const storeRes = await dbQuery(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const storeId = storeRes.rows[0]?.id;
    if (!storeId) {
      sendError(res, 404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
      return;
    }
    const analytics = await buildDailyAnalytics({
      storeId,
      days: query?.days,
    });
    sendSuccess(res, 200, 'Analitik penjualan toko berhasil diambil', analytics);
  });

  router.get('/api/admin/analytics', async ({ req, query, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const analytics = await buildDailyAnalytics({ days: query?.days });
    sendSuccess(res, 200, 'Analitik penjualan platform berhasil diambil', analytics);
  });

  // --- 2. Flash Sale (Public Active) ---
  router.get('/api/flash-sales/active', async ({ res }) => {
    const q = await dbQuery(
      `SELECT
         fs.id, fs.store_id, fs.product_id, fs.original_price, fs.flash_price,
         fs.quota, fs.sold_count, fs.start_at, fs.end_at, fs.status,
         p.title AS product_title, p.preview_urls, p.file_format, p.category_id,
         s.name AS store_name, s.logo_url AS store_logo
       FROM flash_sales fs
       JOIN products p ON p.id = fs.product_id
       JOIN stores s ON s.id = fs.store_id
       WHERE fs.status = 'APPROVED'
         AND fs.end_at > NOW()
         AND fs.sold_count < fs.quota
         AND p.is_active = TRUE
       ORDER BY fs.end_at ASC
       LIMIT 12`
    );

    const items = await Promise.all(
      q.rows.map(async (row) => ({
        ...row,
        original_price: Number(row.original_price),
        flash_price: Number(row.flash_price),
        preview_urls: await refreshPublicImageUrls(row.preview_urls),
        store_logo: await refreshPublicImageUrl(row.store_logo),
      }))
    );

    sendSuccess(res, 200, 'Daftar Flash Sale aktif berhasil diambil', items);
  });

  // --- 3. Flash Sale (Seller Request & List Mine) ---
  router.get('/api/flash-sales/mine', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const storeRes = await dbQuery(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const storeId = storeRes.rows[0]?.id;
    if (!storeId) {
      sendSuccess(res, 200, 'Belum memiliki toko', []);
      return;
    }

    const q = await dbQuery(
      `SELECT
         fs.id, fs.store_id, fs.product_id, fs.original_price, fs.flash_price,
         fs.quota, fs.sold_count, fs.duration_hours, fs.start_at, fs.end_at,
         fs.status, fs.admin_note, fs.created_at, fs.reviewed_at,
         p.title AS product_title, p.preview_urls
       FROM flash_sales fs
       JOIN products p ON p.id = fs.product_id
       WHERE fs.store_id = $1
       ORDER BY fs.created_at DESC
       LIMIT 30`,
      [storeId]
    );

    const items = await Promise.all(
      q.rows.map(async (row) => ({
        ...row,
        original_price: Number(row.original_price),
        flash_price: Number(row.flash_price),
        preview_urls: await refreshPublicImageUrls(row.preview_urls),
      }))
    );
    sendSuccess(res, 200, 'Riwayat pengajuan Flash Sale berhasil diambil', items);
  });

  router.post('/api/flash-sales/request', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const storeRes = await dbQuery(
      'SELECT id, name FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const store = storeRes.rows[0];
    if (!store) {
      sendError(res, 403, 'Anda harus memiliki toko untuk mengajukan Flash Sale', 'STORE_REQUIRED');
      return;
    }

    const productId = String(body?.product_id || '').trim();
    const flashPrice = Math.round(Number(body?.flash_price || 0));
    const quota = Math.max(1, Math.min(500, Math.round(Number(body?.quota || 10))));
    const durationHours = Math.max(
      1,
      Math.min(168, Math.round(Number(body?.duration_hours || 24)))
    );

    const prodRes = await dbQuery(
      'SELECT id, title, price, original_price FROM products WHERE id = $1 AND store_id = $2 LIMIT 1',
      [productId, store.id]
    );
    const prod = prodRes.rows[0];
    if (!prod) {
      sendError(res, 404, 'Produk tidak ditemukan di toko Anda', 'PRODUCT_NOT_FOUND');
      return;
    }

    const basePrice = Number(prod.original_price || prod.price);
    if (flashPrice < 1000 || flashPrice >= basePrice) {
      sendError(
        res,
        400,
        `Harga Flash Sale harus minimal Rp1.000 dan lebih kecil dari harga normal (Rp${basePrice.toLocaleString('id-ID')})`,
        'VALIDATION_ERROR'
      );
      return;
    }

    const id = `fs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ins = await dbQuery(
      `INSERT INTO flash_sales (
         id, store_id, product_id, original_price, flash_price, quota, duration_hours, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
       RETURNING *`,
      [id, store.id, prod.id, basePrice, flashPrice, quota, durationHours]
    );

    sendSuccess(
      res,
      201,
      'Pengajuan Flash Sale dikirim, menunggu persetujuan Super Admin',
      ins.rows[0]
    );
  });

  // --- 4. Flash Sale (Super Admin Review) ---
  router.get('/api/admin/flash-sales', async ({ req, query, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const statusFilter = String(query?.status || 'ALL').toUpperCase();
    const whereClause =
      statusFilter !== 'ALL' ? 'WHERE fs.status = $1' : '';
    const params = statusFilter !== 'ALL' ? [statusFilter] : [];

    const q = await dbQuery(
      `SELECT
         fs.id, fs.store_id, fs.product_id, fs.original_price, fs.flash_price,
         fs.quota, fs.sold_count, fs.duration_hours, fs.start_at, fs.end_at,
         fs.status, fs.admin_note, fs.created_at, fs.reviewed_at,
         p.title AS product_title, p.preview_urls,
         s.name AS store_name, s.user_id AS seller_user_id
       FROM flash_sales fs
       JOIN products p ON p.id = fs.product_id
       JOIN stores s ON s.id = fs.store_id
       ${whereClause}
       ORDER BY
         CASE fs.status WHEN 'PENDING' THEN 0 WHEN 'APPROVED' THEN 1 ELSE 2 END,
         fs.created_at DESC
       LIMIT 100`,
      params
    );

    const items = await Promise.all(
      q.rows.map(async (row) => ({
        ...row,
        original_price: Number(row.original_price),
        flash_price: Number(row.flash_price),
        preview_urls: await refreshPublicImageUrls(row.preview_urls),
      }))
    );

    sendSuccess(res, 200, 'Daftar pengajuan Flash Sale berhasil diambil', items);
  });

  router.post('/api/admin/flash-sales/:id/review', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const decision = String(body?.decision || '').toUpperCase();
    const note = String(body?.admin_note || '').trim();

    if (decision !== 'APPROVE' && decision !== 'REJECT') {
      sendError(res, 400, 'Keputusan harus APPROVE atau REJECT', 'VALIDATION_ERROR');
      return;
    }

    const existingRes = await dbQuery(
      `SELECT fs.*, p.title AS product_title, s.user_id AS seller_user_id
       FROM flash_sales fs
       JOIN products p ON p.id = fs.product_id
       JOIN stores s ON s.id = fs.store_id
       WHERE fs.id = $1 LIMIT 1`,
      [params.id]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      sendError(res, 404, 'Pengajuan Flash Sale tidak ditemukan', 'NOT_FOUND');
      return;
    }

    let updated;
    if (decision === 'APPROVE') {
      const hours = Number(existing.duration_hours || 24);
      const upd = await dbQuery(
        `UPDATE flash_sales
         SET status = 'APPROVED',
             start_at = NOW(),
             end_at = NOW() + ($2::int * INTERVAL '1 hour'),
             admin_note = $3,
             reviewed_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [params.id, hours, note || null]
      );
      updated = upd.rows[0];

      await notificationRepository
        .create({
          userId: existing.seller_user_id,
          title: 'Flash Sale Disetujui!',
          body: `Produk "${existing.product_title}" sekarang aktif di Flash Sale Beranda selama ${hours} jam.`,
          type: 'FLASH_SALE',
        })
        .catch(() => {});
    } else {
      const upd = await dbQuery(
        `UPDATE flash_sales
         SET status = 'REJECTED',
             admin_note = $2,
             reviewed_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [params.id, note || 'Ditolak oleh Super Admin']
      );
      updated = upd.rows[0];

      await notificationRepository
        .create({
          userId: existing.seller_user_id,
          title: 'Flash Sale Ditolak',
          body: `Pengajuan "${existing.product_title}" ditolak. ${note ? `Catatan: ${note}` : ''}`.trim(),
          type: 'FLASH_SALE',
        })
        .catch(() => {});
    }

    sendSuccess(
      res,
      200,
      decision === 'APPROVE'
        ? 'Flash Sale disetujui dan langsung aktif di Beranda'
        : 'Pengajuan Flash Sale ditolak',
      updated
    );
  });
}
