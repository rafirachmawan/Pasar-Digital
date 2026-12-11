import { query as dbQuery, withTransaction } from '../../core/db.js';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';

export function registerPriorityRoutes(router) {
  router.get('/api/priority/packages', async ({ res }) => {
    const result = await dbQuery(
      'SELECT id, name, duration_days, price, description FROM priority_packages ORDER BY duration_days ASC'
    );
    sendSuccess(res, 200, 'Daftar paket Toko Prioritas berhasil diambil', result.rows);
  });

  router.post('/api/priority/subscribe', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const {
      package_id,
      target_product_id = null,
      title,
      banner_url,
      banner_base64,
      pay_with_balance = false,
    } = body;

    const pkgRes = await dbQuery(
      'SELECT id, name, duration_days, price FROM priority_packages WHERE id = $1 LIMIT 1',
      [package_id]
    );
    const pkg = pkgRes.rows[0];
    if (!pkg) {
      sendError(res, 404, 'Paket prioritas tidak ditemukan', 'PACKAGE_NOT_FOUND');
      return;
    }

    const result = await withTransaction(async (client) => {
      const storeRes = await client.query(
        'SELECT id, name FROM stores WHERE user_id = $1 LIMIT 1',
        [user.id]
      );
      const store = storeRes.rows[0];
      if (!store) return { noStore: true };

      if (pay_with_balance) {
        const debitRes = await client.query(
          'UPDATE stores SET balance = balance - $1 WHERE id = $2 AND balance >= $1 RETURNING balance',
          [pkg.price, store.id]
        );
        if (!debitRes.rows[0]) return { insufficient: true };

        await client.query(
          `INSERT INTO wallet_transactions (id, store_id, type, amount, description, status)
           VALUES ($1, $2, 'WITHDRAW', $3, $4, 'COMPLETED')`,
          [`wtx_${Date.now()}`, store.id, pkg.price, `Pembelian ${pkg.name}`]
        );
      }

      const startDate = new Date();
      const endDate = new Date(
        startDate.getTime() + pkg.duration_days * 24 * 60 * 60 * 1000
      );

      const subRes = await client.query(
        `INSERT INTO priority_subscriptions (id, store_id, title, banner_url, target_product_id, start_date, end_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE')
         RETURNING id, store_id, title, banner_url, target_product_id, start_date, end_date, status`,
        [
          `prio_${Date.now()}`,
          store.id,
          title || `Promo ${store.name}`,
          banner_base64
            ? `data:image/jpeg;base64,${banner_base64}`
            : banner_url || 'https://picsum.photos/seed/newpromo/1200/500',
          target_product_id,
          startDate.toISOString(),
          endDate.toISOString(),
        ]
      );

      return { subscription: subRes.rows[0] };
    });

    if (result.noStore) {
      sendError(res, 404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
      return;
    }
    if (result.insufficient) {
      sendError(res, 400, 'Saldo toko tidak cukup untuk membeli paket ini', 'INSUFFICIENT_BALANCE');
      return;
    }

    sendSuccess(res, 201, 'Paket Toko Prioritas berhasil diaktifkan', result.subscription);
  });
}
