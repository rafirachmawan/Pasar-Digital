import { query as dbQuery, withTransaction } from '../../core/db.js';
import {
  calculateGatewayFee,
  chargeMidtrans,
  checkMidtransStatus,
  isMidtransConfigured,
  verifyMidtransSignature,
} from '../../core/midtrans.js';
import { ServiceError } from '../auth/auth.service.js';
import { affiliateRepository } from '../affiliate/affiliate.repository.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { orderRepository } from './order.repository.js';

async function settleGroupOrOrderAtomic(groupIdOrOrderId) {
  const result = await withTransaction(async (client) => {
    const ordersRes = await client.query(
      `SELECT id, buyer_id, product_id, store_id, amount, status,
              affiliate_user_id, affiliate_commission_amount
       FROM orders
       WHERE checkout_group_id = $1 OR id = $1
       FOR UPDATE`,
      [groupIdOrOrderId]
    );

    const rows = ordersRes.rows;
    if (rows.length === 0) return { notFound: true };

    const pendingRows = rows.filter((r) => r.status !== 'PAID');
    if (pendingRows.length === 0) {
      return { alreadyPaid: true, orders: rows };
    }

    const updatedOrders = [];
    const notificationsToSend = [];

    for (const order of pendingRows) {
      const updatedOrderRes = await client.query(
        `UPDATE orders
         SET status = 'PAID', paid_at = NOW()
         WHERE id = $1
         RETURNING id, buyer_id, product_id, store_id, amount, platform_fee, gateway_fee,
                   checkout_group_id, payment_method, bank_code, status, payment_url,
                   va_number, qris_string, qr_image_url, created_at, paid_at`,
        [order.id]
      );
      updatedOrders.push(updatedOrderRes.rows[0]);

      await client.query(
        `INSERT INTO user_entitlements (id, user_id, product_id, order_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, product_id) DO NOTHING`,
        [
          `ent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          order.buyer_id,
          order.product_id,
          order.id,
        ]
      );

      const productRes = await client.query(
        'SELECT title, affiliate_commission_pct FROM products WHERE id = $1 LIMIT 1',
        [order.product_id]
      );
      const productTitle = productRes.rows[0]?.title || order.product_id;
      const commissionPct = Number(productRes.rows[0]?.affiliate_commission_pct || 0);

      const affiliateUserId = order.affiliate_user_id || null;
      const affiliateCommission = affiliateUserId
        ? Math.min(Number(order.affiliate_commission_amount || 0), Number(order.amount))
        : 0;
      const sellerNetAmount = Number(order.amount) - affiliateCommission;

      await client.query(
        'UPDATE stores SET balance = balance + $1 WHERE id = $2',
        [sellerNetAmount, order.store_id]
      );

      // Update active Flash Sale quota & auto-end when sold out
      await client.query(
        `UPDATE flash_sales
         SET sold_count = sold_count + 1,
             status = CASE WHEN sold_count + 1 >= quota THEN 'ENDED' ELSE status END
         WHERE product_id = $1
           AND status = 'APPROVED'
           AND end_at > NOW()
           AND sold_count < quota`,
        [order.product_id]
      );

      await client.query(
        `INSERT INTO wallet_transactions (id, store_id, type, amount, description, status)
         VALUES ($1, $2, 'CREDIT', $3, $4, 'COMPLETED')`,
        [
          `wtx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          order.store_id,
          sellerNetAmount,
          affiliateCommission > 0
            ? `Penjualan: ${productTitle} (potong affiliate Rp${affiliateCommission.toLocaleString('id-ID')})`
            : `Penjualan: ${productTitle}`,
        ]
      );

      if (affiliateUserId && affiliateCommission > 0) {
        await client.query(
          'UPDATE users SET affiliate_balance = COALESCE(affiliate_balance, 0) + $1 WHERE id = $2',
          [affiliateCommission, affiliateUserId]
        );
        await client.query(
          `INSERT INTO affiliate_earnings (id, order_id, product_id, affiliate_user_id, amount, commission_pct)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (order_id) DO NOTHING`,
          [
            `afe_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            order.id,
            order.product_id,
            affiliateUserId,
            affiliateCommission,
            commissionPct,
          ]
        );
      }

      const storeRes = await client.query(
        'SELECT user_id FROM stores WHERE id = $1 LIMIT 1',
        [order.store_id]
      );
      notificationsToSend.push({
        buyerId: order.buyer_id,
        sellerUserId: storeRes.rows[0]?.user_id || null,
        affiliateUserId,
        affiliateCommission,
        productTitle,
        amount: sellerNetAmount,
      });
    }

    return { alreadyPaid: false, orders: updatedOrders, notificationsToSend };
  });

  if (result.notFound) {
    throw new ServiceError(404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
  }

  if (!result.alreadyPaid && Array.isArray(result.notificationsToSend)) {
    for (const item of result.notificationsToSend) {
      await Promise.all([
        notificationRepository
          .create({
            userId: item.buyerId,
            title: 'Pembayaran Berhasil',
            body: `Aset "${item.productTitle}" sudah terbuka di Koleksi Saya.`,
            type: 'ORDER_PAID',
          })
          .catch(() => {}),
        item.sellerUserId
          ? notificationRepository
              .create({
                userId: item.sellerUserId,
                title: 'Penjualan Baru Masuk',
                body:
                  item.affiliateCommission > 0
                    ? `"${item.productTitle}" terjual (+Rp${Number(item.amount).toLocaleString('id-ID')} bersih setelah komisi affiliate Rp${Number(item.affiliateCommission).toLocaleString('id-ID')}).`
                    : `"${item.productTitle}" terjual (+Rp${Number(item.amount).toLocaleString('id-ID')}).`,
                type: 'NEW_SALE',
              })
              .catch(() => {})
          : Promise.resolve(),
        item.affiliateUserId && item.affiliateCommission > 0
          ? notificationRepository
              .create({
                userId: item.affiliateUserId,
                title: 'Komisi Affiliate Masuk!',
                body: `Anda mendapatkan upah affiliate +Rp${Number(item.affiliateCommission).toLocaleString('id-ID')} dari penjualan "${item.productTitle}".`,
                type: 'AFFILIATE_EARNING',
              })
              .catch(() => {})
          : Promise.resolve(),
      ]);
    }
  }

  return result;
}

function mapMidtransTerminalStatus(txStatus) {
  if (txStatus === 'expire') return 'EXPIRED';
  if (txStatus === 'cancel' || txStatus === 'deny') return 'CANCELLED';
  return null;
}

export const orderService = {
  async listByBuyer(buyerId) {
    return orderRepository.findByBuyer(buyerId);
  },

  async createGroupCheckout(
    buyerId,
    {
      product_ids = [],
      payment_method = 'QRIS',
      bank_code = 'bca',
      affiliate_code = null,
    }
  ) {
    const ids = Array.isArray(product_ids)
      ? [...new Set(product_ids.map((id) => String(id).trim()).filter(Boolean))]
      : [];
    if (ids.length === 0) {
      throw new ServiceError(
        400,
        'Pilih minimal 1 produk untuk checkout',
        'VALIDATION_ERROR'
      );
    }

    const products = [];
    for (const productId of ids) {
      const product = await orderRepository.findActiveProduct(productId);
      if (!product) {
        throw new ServiceError(
          404,
          'Produk tidak ditemukan atau nonaktif',
          'PRODUCT_NOT_FOUND'
        );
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
          `Produk "${product.title}" sudah Anda miliki di Koleksi Saya`,
          'ALREADY_OWNED'
        );
      }
      const flashRes = await dbQuery(
        `SELECT flash_price
         FROM flash_sales
         WHERE product_id = $1
           AND status = 'APPROVED'
           AND end_at > NOW()
           AND sold_count < quota
         ORDER BY end_at ASC
         LIMIT 1`,
        [product.id]
      );
      const effectivePrice = flashRes.rows[0]
        ? Number(flashRes.rows[0].flash_price)
        : Number(product.price);
      products.push({ ...product, price: effectivePrice });
    }

    const method = payment_method === 'VA' ? 'VA' : 'QRIS';
    const subtotal = products.reduce((sum, p) => sum + Number(p.price), 0);
    const gatewayFee = calculateGatewayFee(subtotal, method);
    const totalAmount = subtotal + gatewayFee;
    const groupId = `GRP-${Date.now()}`;
    const customer = await orderRepository.findCustomerById(buyerId);

    const itemDetails = products.map((p) => ({
      id: p.id,
      price: Number(p.price),
      quantity: 1,
      name: String(p.title).slice(0, 50),
    }));
    if (gatewayFee > 0) {
      itemDetails.push({
        id: 'GATEWAY_FEE',
        price: gatewayFee,
        quantity: 1,
        name:
          method === 'VA'
            ? 'Biaya Layanan Virtual Account'
            : 'Biaya Layanan QRIS (0.7%)',
      });
    }

    let gatewayRes;
    try {
      gatewayRes = await chargeMidtrans({
        groupId,
        grossAmount: totalAmount,
        paymentMethod: method,
        bankCode: bank_code,
        customer,
        items: itemDetails,
      });
    } catch (err) {
      throw new ServiceError(
        502,
        err instanceof Error ? err.message : 'Gagal menghubungi Midtrans',
        'PAYMENT_GATEWAY_ERROR'
      );
    }

    let resolvedAffiliate = null;
    if (affiliate_code && String(affiliate_code).trim()) {
      const codeClean = String(affiliate_code).trim().toUpperCase();
      const link = await affiliateRepository.findLinkByCode(codeClean);
      if (
        link &&
        link.user_id !== buyerId &&
        link.store_owner_id !== link.user_id &&
        link.affiliate_enabled &&
        Number(link.affiliate_commission_pct || 0) > 0 &&
        ids.includes(link.product_id)
      ) {
        resolvedAffiliate = link;
      } else {
        throw new ServiceError(
          400,
          'Kode affiliate tidak valid atau produk tidak mengaktifkan affiliate',
          'INVALID_AFFILIATE_CODE'
        );
      }
    }

    const createdOrders = [];
    for (let i = 0; i < products.length; i += 1) {
      const prod = products[i];
      const orderId = `ord_${Date.now()}_${i}`;
      const isAffiliateTarget =
        resolvedAffiliate && resolvedAffiliate.product_id === prod.id;
      const affiliateCommission = isAffiliateTarget
        ? Math.round(
            Number(prod.price) *
              (Number(prod.affiliate_commission_pct || 0) / 100)
          )
        : 0;
      const order = await orderRepository.createOrder({
        id: orderId,
        buyerId,
        productId: prod.id,
        storeId: prod.store_id,
        amount: prod.price,
        gatewayFee: i === 0 ? gatewayFee : 0,
        checkoutGroupId: groupId,
        paymentMethod: method,
        bankCode: gatewayRes.bankCode,
        paymentUrl: gatewayRes.paymentUrl,
        vaNumber: gatewayRes.vaNumber,
        qrisString: gatewayRes.qrisString,
        qrImageUrl: gatewayRes.qrImageUrl,
        affiliateUserId: isAffiliateTarget ? resolvedAffiliate.user_id : null,
        affiliateCommissionAmount: affiliateCommission,
      });
      createdOrders.push(order);
    }

    return {
      checkout_group_id: groupId,
      subtotal,
      gateway_fee: gatewayFee,
      total_amount: totalAmount,
      payment_method: method,
      bank_code: gatewayRes.bankCode,
      va_number: gatewayRes.vaNumber,
      qris_string: gatewayRes.qrisString,
      qr_image_url: gatewayRes.qrImageUrl,
      is_midtrans_live: gatewayRes.isMidtransLive,
      orders: createdOrders,
      products,
    };
  },

  async createOrder(buyerId, { product_id, payment_method = 'QRIS', bank_code = 'bca' }) {
    const checkout = await this.createGroupCheckout(buyerId, {
      product_ids: [product_id],
      payment_method,
      bank_code,
    });
    return {
      order: checkout.orders[0],
      product: checkout.products[0],
      checkout_group_id: checkout.checkout_group_id,
      gateway_fee: checkout.gateway_fee,
      total_amount: checkout.total_amount,
      qr_image_url: checkout.qr_image_url,
      is_midtrans_live: checkout.is_midtrans_live,
    };
  },

  async getDetail(orderId, buyerId) {
    const order = await orderRepository.findByIdAndBuyer(orderId, buyerId);
    if (!order) {
      throw new ServiceError(404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
    }
    const groupKey = order.checkout_group_id || order.id;
    const groupOrders = await orderRepository.findByGroupAndBuyer(groupKey, buyerId);
    const orders = groupOrders.length > 0 ? groupOrders : [order];
    const products = (
      await Promise.all(orders.map((o) => orderRepository.findActiveProduct(o.product_id)))
    ).filter(Boolean);
    const product =
      products.find((p) => p.id === order.product_id) ||
      (await orderRepository.findActiveProduct(order.product_id));
    return { order, product, orders, products };
  },

  async checkGroupStatus(groupId, buyerId) {
    const orders = await orderRepository.findByGroupAndBuyer(groupId, buyerId);
    if (orders.length === 0) {
      throw new ServiceError(404, 'Tagihan tidak ditemukan', 'ORDER_NOT_FOUND');
    }

    const allPaid = orders.every((o) => o.status === 'PAID');
    if (allPaid) {
      return { status: 'PAID', orders };
    }

    const terminalExisting = orders.find(
      (o) => o.status === 'EXPIRED' || o.status === 'CANCELLED'
    );
    if (terminalExisting) {
      return { status: terminalExisting.status, orders };
    }

    if (isMidtransConfigured()) {
      const mtStatus = await checkMidtransStatus(groupId);
      const txStatus = mtStatus?.transaction_status;
      const fraudStatus = mtStatus?.fraud_status;
      const isSettled =
        txStatus === 'settlement' ||
        (txStatus === 'capture' && fraudStatus !== 'challenge');

      if (isSettled) {
        const settled = await settleGroupOrOrderAtomic(groupId);
        return { status: 'PAID', orders: settled.orders };
      }

      const terminalStatus = mapMidtransTerminalStatus(txStatus);
      if (terminalStatus) {
        const updated = await orderRepository.updateGroupStatus(groupId, terminalStatus);
        return {
          status: terminalStatus,
          orders: updated.length > 0 ? updated : orders,
        };
      }
    }

    return { status: orders[0].status, orders };
  },

  async handleMidtransWebhook(payload) {
    const {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: txStatus,
      fraud_status: fraudStatus,
    } = payload || {};

    if (!orderId) {
      throw new ServiceError(400, 'order_id wajib ada', 'VALIDATION_ERROR');
    }

    const validSig = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });
    if (!validSig) {
      throw new ServiceError(401, 'Signature Midtrans tidak valid', 'INVALID_SIGNATURE');
    }

    const isPaid =
      txStatus === 'settlement' ||
      (txStatus === 'capture' && fraudStatus !== 'challenge');

    if (isPaid) {
      const settled = await settleGroupOrOrderAtomic(orderId);
      return { settled: true, alreadyPaid: settled.alreadyPaid, orders: settled.orders };
    }

    const terminalStatus = mapMidtransTerminalStatus(txStatus);
    if (terminalStatus) {
      const updated = await orderRepository.updateGroupStatus(orderId, terminalStatus);
      return {
        settled: false,
        status: terminalStatus,
        transaction_status: txStatus,
        updated_count: updated.length,
      };
    }

    return { settled: false, transaction_status: txStatus };
  },

  async simulatePay(orderIdOrGroupId, buyerId) {
    const orders = await orderRepository.findByGroupAndBuyer(
      orderIdOrGroupId,
      buyerId
    );
    if (orders.length === 0) {
      throw new ServiceError(404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
    }
    const settled = await settleGroupOrOrderAtomic(orderIdOrGroupId);
    return {
      alreadyPaid: settled.alreadyPaid,
      order: settled.orders[0],
      orders: settled.orders,
    };
  },
};
