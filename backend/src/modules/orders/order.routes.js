import { query as dbQuery, withTransaction } from '../../core/db.js';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';

export function registerOrderRoutes(router) {
  router.post('/api/orders', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const { product_id, payment_method = 'QRIS' } = body;
    const productRes = await dbQuery(
      `SELECT p.id, p.store_id, s.name AS store_name, p.category_id, p.title, p.description,
              p.price, p.file_format, p.file_size_mb, p.file_key, p.preview_urls
       FROM products p
       JOIN stores s ON s.id = p.store_id
       WHERE p.id = $1 AND p.is_active = TRUE
       LIMIT 1`,
      [product_id]
    );
    const product = productRes.rows[0];
    if (!product) {
      sendError(res, 404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
      return;
    }

    const ownedRes = await dbQuery(
      'SELECT id FROM user_entitlements WHERE user_id = $1 AND product_id = $2 LIMIT 1',
      [user.id, product.id]
    );
    if (ownedRes.rows[0]) {
      sendError(res, 400, 'Anda sudah memiliki akses produk ini di Koleksi Saya', 'ALREADY_OWNED');
      return;
    }

    const orderId = `ord_${Date.now()}`;
    const method = payment_method === 'VA' ? 'VA' : 'QRIS';
    const paymentUrl = `https://pay.example.com/${method.toLowerCase()}/${orderId}`;
    const vaNumber = method === 'VA' ? '8808123456789012' : null;
    const qrisString = method === 'QRIS' ? `000201010212DEMOQRIS${orderId}` : null;

    const orderRes = await dbQuery(
      `INSERT INTO orders (id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, va_number, qris_string)
       VALUES ($1, $2, $3, $4, $5, 0, $6, 'PENDING', $7, $8, $9)
       RETURNING id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, va_number, qris_string, created_at`,
      [orderId, user.id, product.id, product.store_id, product.price, method, paymentUrl, vaNumber, qrisString]
    );

    sendSuccess(res, 201, 'Pesanan berhasil dibuat, silakan selesaikan pembayaran', {
      order: orderRes.rows[0],
      product,
    });
  });

  router.get('/api/orders/:id', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const orderRes = await dbQuery(
      'SELECT id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, va_number, qris_string, created_at FROM orders WHERE id = $1 AND buyer_id = $2 LIMIT 1',
      [params.id, user.id]
    );
    const order = orderRes.rows[0];
    if (!order) {
      sendError(res, 404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
      return;
    }

    const productRes = await dbQuery(
      'SELECT id, store_id, category_id, title, description, price, file_format, file_size_mb, preview_urls FROM products WHERE id = $1 LIMIT 1',
      [order.product_id]
    );
    sendSuccess(res, 200, 'Detail pesanan berhasil diambil', {
      order,
      product: productRes.rows[0] || null,
    });
  });

  /**
   * Simulasi Webhook Payment Gateway (idempoten + atomic transaction).
   */
  router.post('/api/orders/:id/simulate-pay', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const result = await withTransaction(async (client) => {
      const orderRes = await client.query(
        'SELECT id, buyer_id, product_id, store_id, amount, status FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE',
        [params.id, user.id]
      );
      const order = orderRes.rows[0];
      if (!order) {
        return { notFound: true };
      }

      if (order.status === 'PAID') {
        return { alreadyPaid: true, order };
      }

      const updatedOrderRes = await client.query(
        "UPDATE orders SET status = 'PAID', paid_at = NOW() WHERE id = $1 RETURNING id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, created_at, paid_at",
        [order.id]
      );

      await client.query(
        `INSERT INTO user_entitlements (id, user_id, product_id, order_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, product_id) DO NOTHING`,
        [`ent_${Date.now()}`, order.buyer_id, order.product_id, order.id]
      );

      const productRes = await client.query(
        'SELECT title FROM products WHERE id = $1 LIMIT 1',
        [order.product_id]
      );
      const productTitle = productRes.rows[0]?.title || order.product_id;

      // 100% harga produk masuk ke saldo toko (komisi 0%)
      await client.query(
        'UPDATE stores SET balance = balance + $1 WHERE id = $2',
        [order.amount, order.store_id]
      );

      await client.query(
        `INSERT INTO wallet_transactions (id, store_id, type, amount, description, status)
         VALUES ($1, $2, 'CREDIT', $3, $4, 'COMPLETED')`,
        [
          `wtx_${Date.now()}`,
          order.store_id,
          order.amount,
          `Penjualan: ${productTitle}`,
        ]
      );

      return { order: updatedOrderRes.rows[0] };
    });

    if (result.notFound) {
      sendError(res, 404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
      return;
    }
    if (result.alreadyPaid) {
      sendSuccess(res, 200, 'Pesanan sudah berstatus PAID', { order: result.order });
      return;
    }

    sendSuccess(res, 200, 'Pembayaran berhasil dikonfirmasi (Atomic DB)', {
      order: result.order,
      entitlement_granted: true,
    });
  });
}
