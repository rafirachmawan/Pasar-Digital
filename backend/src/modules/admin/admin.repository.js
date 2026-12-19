import { query as dbQuery, withTransaction } from '../../core/db.js';

export const adminRepository = {
  async findAdminByEmail(email) {
    const result = await dbQuery(
      "SELECT id, google_id, email, name, avatar_url, role FROM users WHERE LOWER(email) = $1 AND role = 'ADMIN' LIMIT 1",
      [email]
    );
    return result.rows[0] || null;
  },

  async getOverviewStats() {
    const [
      users,
      stores,
      products,
      pendingWd,
      appFees,
      orders,
      activeBanners,
      categoryBreakdown,
      topStores,
      recentOrders,
    ] = await Promise.all([
      dbQuery('SELECT COUNT(*)::int AS cnt FROM users'),
      dbQuery(
        'SELECT COUNT(*)::int AS cnt, COALESCE(SUM(balance), 0)::bigint AS total_balance FROM stores'
      ),
      dbQuery(
        'SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active)::int AS active FROM products'
      ),
      dbQuery(
        "SELECT COUNT(*)::int AS cnt, COALESCE(SUM(amount), 0)::bigint AS total_amount FROM wallet_transactions WHERE type = 'WITHDRAW' AND status = 'PENDING_WITHDRAW'"
      ),
      dbQuery(
        `SELECT
           (SELECT COALESCE(SUM(fee_amount) FILTER (WHERE status = 'COMPLETED'), 0)::bigint
            FROM wallet_transactions WHERE type = 'WITHDRAW') AS total_fees_collected,
           (SELECT COALESCE(SUM(fee_amount) FILTER (WHERE status = 'PENDING_WITHDRAW'), 0)::bigint
            FROM wallet_transactions WHERE type = 'WITHDRAW') AS pending_app_fee,
           (SELECT COALESCE(SUM(amount), 0)::bigint
            FROM app_withdraws WHERE status IN ('COMPLETED', 'QUEUED', 'PROCESSING')) AS total_app_withdrawn`
      ),
      dbQuery(
        "SELECT COUNT(*)::int AS cnt, COALESCE(SUM(amount), 0)::bigint AS gmv FROM orders WHERE status = 'PAID'"
      ),
      dbQuery(
        "SELECT COUNT(*)::int AS cnt FROM priority_subscriptions WHERE status = 'ACTIVE' AND end_date > NOW()"
      ),
      dbQuery(
        `SELECT c.id AS category_id, c.name AS category_name,
                COUNT(p.id)::int AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.is_active = TRUE
         WHERE c.id <> 'all'
         GROUP BY c.id, c.name
         ORDER BY product_count DESC, c.name ASC`
      ),
      dbQuery(
        `SELECT s.id, s.name, u.email AS owner_email, s.balance,
                (SELECT COUNT(*)::int FROM products p WHERE p.store_id = s.id) AS product_count,
                (SELECT COUNT(*)::int FROM orders o WHERE o.store_id = s.id AND o.status = 'PAID') AS paid_orders,
                (SELECT COALESCE(SUM(o.amount), 0)::bigint FROM orders o WHERE o.store_id = s.id AND o.status = 'PAID') AS revenue
         FROM stores s
         JOIN users u ON u.id = s.user_id
         ORDER BY revenue DESC, s.balance DESC
         LIMIT 6`
      ),
      dbQuery(
        `SELECT o.id, p.title AS product_title, s.name AS store_name,
                u.name AS buyer_name, o.amount, o.payment_method, o.status, o.created_at
         FROM orders o
         JOIN products p ON p.id = o.product_id
         JOIN stores s ON s.id = o.store_id
         JOIN users u ON u.id = o.buyer_id
         ORDER BY o.created_at DESC
         LIMIT 6`
      ),
    ]);

    return {
      total_users: users.rows[0].cnt,
      total_stores: stores.rows[0].cnt,
      total_store_balance: Number(stores.rows[0].total_balance),
      total_products: products.rows[0].total,
      active_products: products.rows[0].active,
      pending_withdraw_count: pendingWd.rows[0].cnt,
      pending_withdraw_amount: Number(pendingWd.rows[0].total_amount),
      app_balance: Math.max(
        0,
        Number(appFees.rows[0].total_fees_collected) -
          Number(appFees.rows[0].total_app_withdrawn)
      ),
      total_fees_collected: Number(appFees.rows[0].total_fees_collected),
      total_app_withdrawn: Number(appFees.rows[0].total_app_withdrawn),
      pending_app_fee: Number(appFees.rows[0].pending_app_fee),
      withdraw_fee_percent: 3,
      total_paid_orders: orders.rows[0].cnt,
      total_gmv: Number(orders.rows[0].gmv),
      active_priority_banners: activeBanners.rows[0].cnt,
      category_breakdown: categoryBreakdown.rows,
      top_stores: topStores.rows.map((r) => ({
        ...r,
        balance: Number(r.balance),
        revenue: Number(r.revenue),
      })),
      recent_orders: recentOrders.rows.map((r) => ({
        ...r,
        amount: Number(r.amount),
      })),
    };
  },

  async findAllStoresWithProducts() {
    const [storesRes, productsRes] = await Promise.all([
      dbQuery(
        `SELECT s.id, s.user_id, s.name, s.slug, s.description, s.logo_url,
                s.bank_info, s.balance, s.created_at,
                u.name AS owner_name, u.email AS owner_email,
                (SELECT COUNT(*)::int FROM priority_subscriptions ps
                 WHERE ps.store_id = s.id AND ps.status = 'ACTIVE' AND ps.end_date > NOW()) AS active_promos
         FROM stores s
         JOIN users u ON u.id = s.user_id
         ORDER BY s.created_at ASC`
      ),
      dbQuery(
        `SELECT id, store_id, category_id, title, description, price, file_format,
                file_size_mb, file_key, preview_urls, is_active, created_at
         FROM products
         ORDER BY created_at DESC`
      ),
    ]);

    const productsByStore = new Map();
    for (const prod of productsRes.rows) {
      if (!productsByStore.has(prod.store_id)) {
        productsByStore.set(prod.store_id, []);
      }
      productsByStore.get(prod.store_id).push(prod);
    }

    return storesRes.rows.map((store) => {
      const products = productsByStore.get(store.id) || [];
      return {
        ...store,
        total_products: products.length,
        products,
      };
    });
  },

  async findStoreById(storeId) {
    const result = await dbQuery(
      'SELECT id, user_id, name FROM stores WHERE id = $1 LIMIT 1',
      [storeId]
    );
    return result.rows[0] || null;
  },

  async updateUserPasswordHash(userId, passwordHash) {
    const result = await dbQuery(
      'UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING id, email',
      [passwordHash, userId]
    );
    return result.rows[0] || null;
  },

  async createProductForStore({
    id,
    storeId,
    categoryId,
    title,
    description,
    price,
    fileFormat,
    fileSizeMb,
    fileKey,
    previewUrls,
  }) {
    const result = await dbQuery(
      `INSERT INTO products (id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, TRUE)
       RETURNING id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls, is_active, created_at`,
      [
        id,
        storeId,
        categoryId,
        title,
        description,
        price,
        fileFormat,
        fileSizeMb,
        fileKey,
        JSON.stringify(previewUrls),
      ]
    );
    return result.rows[0];
  },

  async findAllWithdraws() {
    const result = await dbQuery(
      `SELECT wt.id, wt.store_id, s.name AS store_name, s.bank_info,
              wt.amount, wt.fee_amount, wt.net_amount,
              wt.description, wt.status, wt.transfer_proof, wt.created_at
       FROM wallet_transactions wt
       JOIN stores s ON s.id = wt.store_id
       WHERE wt.type = 'WITHDRAW'
       ORDER BY wt.created_at DESC`
    );
    return result.rows;
  },

  async findStoreOwnerByStoreId(storeId) {
    const result = await dbQuery(
      'SELECT user_id, name FROM stores WHERE id = $1 LIMIT 1',
      [storeId]
    );
    return result.rows[0] || null;
  },

  async approveWithdraw(id, transferProof) {
    const result = await dbQuery(
      `UPDATE wallet_transactions
       SET status = 'COMPLETED', transfer_proof = $1
       WHERE id = $2 AND type = 'WITHDRAW' AND status = 'PENDING_WITHDRAW'
       RETURNING id, store_id, type, amount, fee_amount, net_amount, description, status, transfer_proof, created_at`,
      [transferProof, id]
    );
    return result.rows[0] || null;
  },

  async rejectWithdrawAtomic(id) {
    return withTransaction(async (client) => {
      const txRes = await client.query(
        `UPDATE wallet_transactions
         SET status = 'REJECTED'
         WHERE id = $1 AND type = 'WITHDRAW' AND status = 'PENDING_WITHDRAW'
         RETURNING id, store_id, type, amount, fee_amount, net_amount, description, status, created_at`,
        [id]
      );
      const tx = txRes.rows[0];
      if (!tx) return null;

      await client.query(
        'UPDATE stores SET balance = balance + $1 WHERE id = $2',
        [tx.amount, tx.store_id]
      );
      return tx;
    });
  },

  async findAllCategories() {
    const result = await dbQuery(
      "SELECT id, name FROM categories ORDER BY CASE WHEN id = 'all' THEN 0 ELSE 1 END, name ASC"
    );
    return result.rows;
  },

  async findCategoryById(id) {
    const result = await dbQuery('SELECT id FROM categories WHERE id = $1 LIMIT 1', [id]);
    return result.rows[0] || null;
  },

  async createCategory(id, name) {
    const result = await dbQuery(
      'INSERT INTO categories (id, name) VALUES ($1, $2) RETURNING id, name',
      [id, name]
    );
    return result.rows[0];
  },

  async deleteCategory(id) {
    const result = await dbQuery(
      'DELETE FROM categories WHERE id = $1 RETURNING id, name',
      [id]
    );
    return result.rows[0] || null;
  },

  async findAllProductsForModeration() {
    const result = await dbQuery(
      `SELECT p.id, p.store_id, s.name AS store_name, p.category_id,
              p.title, p.price, p.file_format, p.is_active
       FROM products p
       JOIN stores s ON s.id = p.store_id
       ORDER BY p.created_at DESC`
    );
    return result.rows;
  },

  async toggleProductActive(id) {
    const result = await dbQuery(
      `UPDATE products
       SET is_active = NOT is_active
       WHERE id = $1
       RETURNING id, store_id, category_id, title, price, file_format, is_active`,
      [id]
    );
    return result.rows[0] || null;
  },

  async findAllPriorityPackages() {
    const result = await dbQuery(
      'SELECT id, name, duration_days, price, description FROM priority_packages ORDER BY duration_days ASC'
    );
    return result.rows;
  },

  async findAllPrioritySubscriptions() {
    const result = await dbQuery(
      `SELECT ps.id, ps.store_id, s.name AS store_name,
              ps.title, ps.banner_url, ps.target_product_id,
              p.title AS target_product_title,
              ps.start_date, ps.end_date, ps.status
       FROM priority_subscriptions ps
       JOIN stores s ON s.id = ps.store_id
       LEFT JOIN products p ON p.id = ps.target_product_id
       ORDER BY ps.start_date DESC`
    );
    return result.rows;
  },

  async togglePrioritySubscription(id) {
    const result = await dbQuery(
      `UPDATE priority_subscriptions
       SET status = CASE WHEN status = 'ACTIVE' THEN 'EXPIRED' ELSE 'ACTIVE' END
       WHERE id = $1
       RETURNING id, store_id, title, banner_url, target_product_id, start_date, end_date, status`,
      [id]
    );
    return result.rows[0] || null;
  },

  async createPrioritySubscription({
    id,
    storeId,
    title,
    bannerUrl,
    targetProductId,
    startDate,
    endDate,
  }) {
    const result = await dbQuery(
      `INSERT INTO priority_subscriptions (id, store_id, title, banner_url, target_product_id, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE')
       RETURNING id, store_id, title, banner_url, target_product_id, start_date, end_date, status`,
      [id, storeId, title, bannerUrl, targetProductId, startDate, endDate]
    );
    return result.rows[0];
  },

  async updatePriorityPackage(id, { name, price, durationDays, description }) {
    const result = await dbQuery(
      `UPDATE priority_packages
       SET name = COALESCE($1, name),
           price = COALESCE($2, price),
           duration_days = COALESCE($3, duration_days),
           description = COALESCE($4, description)
       WHERE id = $5
       RETURNING id, name, duration_days, price, description`,
      [name, price, durationDays, description, id]
    );
    return result.rows[0] || null;
  },

  async findLatestAppVersion() {
    const result = await dbQuery(
      'SELECT id, version_code, latest_version, apk_url, is_force_update, changelog FROM app_versions ORDER BY updated_at DESC LIMIT 1'
    );
    return result.rows[0] || null;
  },

  async updateAppVersion({ versionCode, latestVersion, apkUrl, isForceUpdate, changelog }) {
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
      [versionCode, latestVersion, apkUrl, isForceUpdate, changelog]
    );
    return result.rows[0] || null;
  },

  async findAllTransactions(statusFilter) {
    const hasFilter = Boolean(statusFilter && statusFilter !== 'ALL');
    const result = await dbQuery(
      `SELECT o.id, o.checkout_group_id, o.amount, o.gateway_fee, o.platform_fee,
              o.payment_method, o.bank_code, o.status, o.payment_url,
              o.created_at, o.paid_at,
              p.id AS product_id, p.title AS product_title, p.file_format,
              s.id AS store_id, s.name AS store_name,
              u.id AS buyer_id, u.name AS buyer_name, u.email AS buyer_email
       FROM orders o
       JOIN products p ON p.id = o.product_id
       JOIN stores s ON s.id = o.store_id
       JOIN users u ON u.id = o.buyer_id
       ${hasFilter ? 'WHERE o.status = $1' : ''}
       ORDER BY o.created_at DESC
       LIMIT 200`,
      hasFilter ? [statusFilter] : []
    );
    return result.rows;
  },

  async getAppWalletSummary() {
    const [statsRes, listRes] = await Promise.all([
      dbQuery(
        `SELECT
           (SELECT COALESCE(SUM(fee_amount) FILTER (WHERE status = 'COMPLETED'), 0)::bigint
            FROM wallet_transactions WHERE type = 'WITHDRAW') AS total_fees_collected,
           (SELECT COALESCE(SUM(fee_amount) FILTER (WHERE status = 'PENDING_WITHDRAW'), 0)::bigint
            FROM wallet_transactions WHERE type = 'WITHDRAW') AS pending_fees,
           (SELECT COALESCE(SUM(amount), 0)::bigint
            FROM app_withdraws WHERE status IN ('COMPLETED', 'QUEUED', 'PROCESSING')) AS total_withdrawn`
      ),
      dbQuery(
        `SELECT id, amount, bank_name, account_number, account_holder, notes,
                status, gateway_provider, gateway_reference, created_at, processed_at
         FROM app_withdraws
         ORDER BY created_at DESC
         LIMIT 50`
      ),
    ]);
    const stats = statsRes.rows[0];
    const totalFees = Number(stats.total_fees_collected || 0);
    const totalWithdrawn = Number(stats.total_withdrawn || 0);
    return {
      available_balance: Math.max(0, totalFees - totalWithdrawn),
      total_fees_collected: totalFees,
      pending_fees: Number(stats.pending_fees || 0),
      total_withdrawn: totalWithdrawn,
      withdraws: listRes.rows.map((r) => ({ ...r, amount: Number(r.amount) })),
    };
  },

  async createAppWithdraw({
    id,
    amount,
    bankName,
    accountNumber,
    accountHolder,
    notes,
    status,
    gatewayProvider,
    gatewayReference,
    gatewayResponse,
  }) {
    const result = await dbQuery(
      `INSERT INTO app_withdraws (
         id, amount, bank_name, account_number, account_holder, notes,
         status, gateway_provider, gateway_reference, gateway_response, processed_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)
       RETURNING id, amount, bank_name, account_number, account_holder, notes,
                 status, gateway_provider, gateway_reference, created_at, processed_at`,
      [
        id,
        amount,
        bankName,
        accountNumber,
        accountHolder,
        notes || null,
        status,
        gatewayProvider,
        gatewayReference || null,
        JSON.stringify(gatewayResponse || {}),
        status === 'COMPLETED' ? new Date().toISOString() : null,
      ]
    );
    return { ...result.rows[0], amount: Number(result.rows[0].amount) };
  },
};
