import { query, withTransaction } from '../../core/db.js';

export const disputeRepository = {
  async findOrderForDispute(orderId, buyerId) {
    const res = await query(
      `SELECT o.id, o.buyer_id, o.product_id, o.store_id, o.amount, o.status,
              p.title AS product_title, s.name AS store_name, s.user_id AS store_owner_id
       FROM orders o
       JOIN products p ON p.id = o.product_id
       JOIN stores s ON s.id = o.store_id
       WHERE o.id = $1 AND o.buyer_id = $2
       LIMIT 1`,
      [orderId, buyerId]
    );
    return res.rows[0] || null;
  },

  async findByOrderId(orderId) {
    const res = await query(
      'SELECT * FROM order_disputes WHERE order_id = $1 LIMIT 1',
      [orderId]
    );
    return res.rows[0] || null;
  },

  async findByBuyerId(buyerId) {
    const res = await query(
      `SELECT d.id, d.order_id, d.buyer_id, d.store_id, d.reason, d.description,
              d.status, d.admin_note, d.created_at, d.resolved_at,
              p.title AS product_title, o.amount, s.name AS store_name
       FROM order_disputes d
       JOIN orders o ON o.id = d.order_id
       JOIN products p ON p.id = o.product_id
       JOIN stores s ON s.id = d.store_id
       WHERE d.buyer_id = $1
       ORDER BY d.created_at DESC`,
      [buyerId]
    );
    return res.rows;
  },

  async create({ id, orderId, buyerId, storeId, reason, description }) {
    const res = await query(
      `INSERT INTO order_disputes (id, order_id, buyer_id, store_id, reason, description, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'OPEN')
       RETURNING *`,
      [id, orderId, buyerId, storeId, reason, description]
    );
    return res.rows[0];
  },

  async findAllForAdmin() {
    const res = await query(
      `SELECT d.id, d.order_id, d.buyer_id, d.store_id, d.reason, d.description,
              d.status, d.admin_note, d.created_at, d.resolved_at,
              o.amount, o.payment_method, o.checkout_group_id, o.product_id,
              p.title AS product_title,
              s.name AS store_name, s.user_id AS store_owner_id,
              u.name AS buyer_name, u.email AS buyer_email
       FROM order_disputes d
       JOIN orders o ON o.id = d.order_id
       JOIN products p ON p.id = o.product_id
       JOIN stores s ON s.id = d.store_id
       JOIN users u ON u.id = d.buyer_id
       ORDER BY (CASE WHEN d.status = 'OPEN' THEN 0 ELSE 1 END), d.created_at DESC`
    );
    return res.rows;
  },

  async resolveAtomic(disputeId, action, adminNote) {
    return withTransaction(async (client) => {
      const dRes = await client.query(
        `SELECT d.*, o.amount, o.product_id, o.buyer_id, o.store_id,
                p.title AS product_title, s.name AS store_name, s.user_id AS store_owner_id
         FROM order_disputes d
         JOIN orders o ON o.id = d.order_id
         JOIN products p ON p.id = o.product_id
         JOIN stores s ON s.id = d.store_id
         WHERE d.id = $1 AND d.status = 'OPEN'
         LIMIT 1`,
        [disputeId]
      );
      const dispute = dRes.rows[0];
      if (!dispute) return null;

      const nextStatus = action === 'REFUND' ? 'REFUNDED' : 'REJECTED';
      const updRes = await client.query(
        `UPDATE order_disputes
         SET status = $1, admin_note = $2, resolved_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [nextStatus, adminNote || null, disputeId]
      );

      if (action === 'REFUND') {
        await client.query(
          `UPDATE orders SET status = 'REFUNDED' WHERE id = $1`,
          [dispute.order_id]
        );
        await client.query(
          `UPDATE stores SET balance = GREATEST(balance - $1, 0) WHERE id = $2`,
          [dispute.amount, dispute.store_id]
        );
        await client.query(
          `INSERT INTO wallet_transactions (id, store_id, type, amount, description, status)
           VALUES ($1, $2, 'REFUND_DEDUCTION', $3, $4, 'COMPLETED')`,
          [
            `wtx_ref_${Date.now()}`,
            dispute.store_id,
            dispute.amount,
            `Pengembalian dana komplain #${dispute.order_id} (${dispute.product_title})`,
          ]
        );
        await client.query(
          `DELETE FROM user_entitlements WHERE user_id = $1 AND product_id = $2`,
          [dispute.buyer_id, dispute.product_id]
        );
      }

      return {
        dispute: updRes.rows[0],
        meta: dispute,
      };
    });
  },
};
