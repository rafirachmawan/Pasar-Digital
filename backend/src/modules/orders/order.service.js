import { withTransaction } from '../../core/db.js';
import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { orderRepository } from './order.repository.js';

export const orderService = {
  async listByBuyer(buyerId) {
    return orderRepository.findByBuyer(buyerId);
  },

  async createOrder(buyerId, { product_id, payment_method = 'QRIS' }) {
    const product = await orderRepository.findActiveProduct(product_id);
    if (!product) {
      throw new ServiceError(404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
    }

    if (product.store_owner_id === buyerId) {
      throw new ServiceError(
        400,
        'Anda tidak dapat membeli produk dari toko Anda sendiri',
        'CANNOT_BUY_OWN_PRODUCT'
      );
    }

    const owned = await orderRepository.hasEntitlement(buyerId, product.id);
    if (owned) {
      throw new ServiceError(
        400,
        'Anda sudah memiliki akses produk ini di Koleksi Saya',
        'ALREADY_OWNED'
      );
    }

    const orderId = `ord_${Date.now()}`;
    const method = payment_method === 'VA' ? 'VA' : 'QRIS';
    const order = await orderRepository.createOrder({
      id: orderId,
      buyerId,
      productId: product.id,
      storeId: product.store_id,
      amount: product.price,
      paymentMethod: method,
      paymentUrl: `https://pay.example.com/${method.toLowerCase()}/${orderId}`,
      vaNumber: method === 'VA' ? '8808123456789012' : null,
      qrisString: method === 'QRIS' ? `000201010212DEMOQRIS${orderId}` : null,
    });

    return { order, product };
  },

  async getDetail(orderId, buyerId) {
    const order = await orderRepository.findByIdAndBuyer(orderId, buyerId);
    if (!order) {
      throw new ServiceError(404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
    }
    const product = await orderRepository.findActiveProduct(order.product_id);
    return { order, product };
  },

  async simulatePay(orderId, buyerId) {
    const result = await withTransaction(async (client) => {
      const orderRes = await client.query(
        'SELECT id, buyer_id, product_id, store_id, amount, status FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE',
        [orderId, buyerId]
      );
      const order = orderRes.rows[0];
      if (!order) return { notFound: true };
      if (order.status === 'PAID') return { alreadyPaid: true, order };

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

      await client.query(
        'UPDATE stores SET balance = balance + $1 WHERE id = $2',
        [order.amount, order.store_id]
      );

      await client.query(
        `INSERT INTO wallet_transactions (id, store_id, type, amount, description, status)
         VALUES ($1, $2, 'CREDIT', $3, $4, 'COMPLETED')`,
        [`wtx_${Date.now()}`, order.store_id, order.amount, `Penjualan: ${productTitle}`]
      );

      const storeRes = await client.query(
        'SELECT user_id FROM stores WHERE id = $1 LIMIT 1',
        [order.store_id]
      );
      const sellerUserId = storeRes.rows[0]?.user_id || null;

      return {
        order: updatedOrderRes.rows[0],
        productTitle,
        sellerUserId,
      };
    });

    if (result.notFound) {
      throw new ServiceError(404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
    }
    if (result.alreadyPaid) {
      return result;
    }

    await Promise.all([
      notificationRepository
        .create({
          userId: buyerId,
          title: 'Pembayaran Berhasil',
          body: `Aset "${result.productTitle}" sudah terbuka di Koleksi Saya.`,
          type: 'ORDER_PAID',
        })
        .catch(() => {}),
      result.sellerUserId
        ? notificationRepository
            .create({
              userId: result.sellerUserId,
              title: 'Penjualan Baru Masuk',
              body: `"${result.productTitle}" terjual (+Rp${Number(result.order.amount).toLocaleString('id-ID')}).`,
              type: 'NEW_SALE',
            })
            .catch(() => {})
        : Promise.resolve(),
    ]);

    return { order: result.order };
  },
};
