import { query } from '../../core/db.js';

export const affiliateRepository = {
  async findProductForAffiliate(productId) {
    const res = await query(
      `SELECT p.id, p.store_id, p.title, p.price, p.file_format, p.preview_urls,
              p.is_active, p.affiliate_enabled, p.affiliate_commission_pct,
              s.user_id AS store_owner_id, s.name AS store_name
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE p.id = $1
       LIMIT 1`,
      [productId]
    );
    return res.rows[0] || null;
  },

  async findLinkByUserAndProduct(userId, productId) {
    const res = await query(
      `SELECT id, user_id, product_id, code, clicks, created_at
       FROM affiliate_links
       WHERE user_id = $1 AND product_id = $2
       LIMIT 1`,
      [userId, productId]
    );
    return res.rows[0] || null;
  },

  async findLinkByCode(code) {
    const res = await query(
      `SELECT al.id, al.user_id, al.product_id, al.code, al.clicks,
              u.name AS affiliate_name,
              p.title AS product_title, p.price, p.is_active,
              p.affiliate_enabled, p.affiliate_commission_pct,
              s.user_id AS store_owner_id
       FROM affiliate_links al
       JOIN users u ON u.id = al.user_id
       JOIN products p ON p.id = al.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE UPPER(al.code) = UPPER($1)
       LIMIT 1`,
      [code]
    );
    return res.rows[0] || null;
  },

  async createLink({ id, userId, productId, code }) {
    const res = await query(
      `INSERT INTO affiliate_links (id, user_id, product_id, code)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, product_id) DO UPDATE SET product_id = EXCLUDED.product_id
       RETURNING id, user_id, product_id, code, clicks, created_at`,
      [id, userId, productId, code]
    );
    return res.rows[0];
  },

  async getDashboard(userId) {
    const [userRes, linksRes, earningsRes] = await Promise.all([
      query(
        'SELECT COALESCE(affiliate_balance, 0)::bigint AS affiliate_balance FROM users WHERE id = $1 LIMIT 1',
        [userId]
      ),
      query(
        `SELECT al.id, al.product_id, al.code, al.clicks, al.created_at,
                p.title AS product_title, p.price, p.file_format, p.preview_urls,
                p.affiliate_enabled, p.affiliate_commission_pct,
                s.name AS store_name,
                (SELECT COUNT(*)::int FROM affiliate_earnings ae
                 WHERE ae.affiliate_user_id = al.user_id AND ae.product_id = al.product_id) AS sales_count,
                (SELECT COALESCE(SUM(ae.amount), 0)::bigint FROM affiliate_earnings ae
                 WHERE ae.affiliate_user_id = al.user_id AND ae.product_id = al.product_id) AS total_earned
         FROM affiliate_links al
         JOIN products p ON p.id = al.product_id
         JOIN stores s ON s.id = p.store_id
         WHERE al.user_id = $1
         ORDER BY al.created_at DESC`,
        [userId]
      ),
      query(
        `SELECT ae.id, ae.order_id, ae.product_id, ae.amount, ae.commission_pct, ae.created_at,
                p.title AS product_title, s.name AS store_name
         FROM affiliate_earnings ae
         JOIN products p ON p.id = ae.product_id
         JOIN stores s ON s.id = p.store_id
         WHERE ae.affiliate_user_id = $1
         ORDER BY ae.created_at DESC
         LIMIT 50`,
        [userId]
      ),
    ]);

    const balance = Number(userRes.rows[0]?.affiliate_balance || 0);
    const links = linksRes.rows.map((r) => ({
      ...r,
      price: Number(r.price),
      total_earned: Number(r.total_earned || 0),
    }));
    const earnings = earningsRes.rows.map((r) => ({
      ...r,
      amount: Number(r.amount),
    }));
    const totalSales = earnings.length;
    const totalEarned = earnings.reduce((sum, e) => sum + e.amount, 0);

    return {
      affiliate_balance: balance,
      total_links: links.length,
      total_sales: totalSales,
      total_earned: totalEarned,
      links,
      earnings,
    };
  },
};
