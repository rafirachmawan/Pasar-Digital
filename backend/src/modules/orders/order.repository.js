import { query } from '../../core/db.js';

export const orderRepository = {
  async findByBuyer(buyerId) {
    const res = await query(
      `SELECT o.id, o.buyer_id, o.product_id, o.store_id, o.amount, o.platform_fee,
              o.payment_method, o.status, o.payment_url, o.va_number, o.qris_string,
              o.created_at, o.paid_at,
              p.title AS product_title, p.file_format, p.preview_urls,
              s.name AS store_name
       FROM orders o
       JOIN products p ON p.id = o.product_id
       JOIN stores s ON s.id = o.store_id
       WHERE o.buyer_id = $1
       ORDER BY o.created_at DESC`,
      [buyerId]
    );
    return res.rows;
  },

  async findByIdAndBuyer(orderId, buyerId) {
    const res = await query(
      `SELECT id, buyer_id, product_id, store_id, amount, platform_fee, payment_method,
              status, payment_url, va_number, qris_string, created_at, paid_at
       FROM orders WHERE id = $1 AND buyer_id = $2 LIMIT 1`,
      [orderId, buyerId]
    );
    return res.rows[0] || null;
  },

  async findActiveProduct(productId) {
    const res = await query(
      `SELECT p.id, p.store_id, s.user_id AS store_owner_id, s.name AS store_name,
              p.category_id, p.title, p.description,
              p.price, p.file_format, p.file_size_mb, p.file_key, p.preview_urls
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE p.id = $1 AND p.is_active = TRUE
       LIMIT 1`,
      [productId]
    );
    return res.rows[0] || null;
  },

  async hasEntitlement(userId, productId) {
    const res = await query(
      'SELECT id FROM user_entitlements WHERE user_id = $1 AND product_id = $2 LIMIT 1',
      [userId, productId]
    );
    return Boolean(res.rows[0]);
  },

  async createOrder(data) {
    const res = await query(
      `INSERT INTO orders (id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, va_number, qris_string)
       VALUES ($1, $2, $3, $4, $5, 0, $6, 'PENDING', $7, $8, $9)
       RETURNING id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, va_number, qris_string, created_at`,
      [
        data.id,
        data.buyerId,
        data.productId,
        data.storeId,
        data.amount,
        data.paymentMethod,
        data.paymentUrl,
        data.vaNumber,
        data.qrisString,
      ]
    );
    return res.rows[0];
  },
};
