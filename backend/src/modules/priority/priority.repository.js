import { query as dbQuery, withTransaction } from '../../core/db.js';

export const priorityRepository = {
  async findAllPackages() {
    const result = await dbQuery(
      'SELECT id, name, duration_days, price, description FROM priority_packages ORDER BY duration_days ASC'
    );
    return result.rows;
  },

  async findPackageById(packageId) {
    const result = await dbQuery(
      'SELECT id, name, duration_days, price FROM priority_packages WHERE id = $1 LIMIT 1',
      [packageId]
    );
    return result.rows[0] || null;
  },

  async subscribeAtomic({
    userId,
    pkg,
    targetProductId,
    title,
    bannerUrl,
    payWithBalance,
  }) {
    return withTransaction(async (client) => {
      const storeRes = await client.query(
        'SELECT id, name FROM stores WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      const store = storeRes.rows[0];
      if (!store) return { noStore: true };

      if (payWithBalance) {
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
          bannerUrl,
          targetProductId,
          startDate.toISOString(),
          endDate.toISOString(),
        ]
      );

      return { subscription: subRes.rows[0] };
    });
  },
};
