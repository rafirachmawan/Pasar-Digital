import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { orderService } from './order.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerOrderRoutes(router) {
  router.get('/api/orders', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const orders = await orderService.listByBuyer(user.id);
    sendSuccess(res, 200, 'Riwayat pesanan berhasil diambil', orders);
  });

  router.post('/api/orders/checkout', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await orderService.createGroupCheckout(user.id, body);
      sendSuccess(res, 201, 'Tagihan pembayaran berhasil dibuat', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/orders', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await orderService.createOrder(user.id, body);
      sendSuccess(res, 201, 'Pesanan berhasil dibuat, silakan selesaikan pembayaran', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.get('/api/orders/group/:groupId/status', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await orderService.checkGroupStatus(params.groupId, user.id);
      sendSuccess(res, 200, 'Status pembayaran berhasil diperiksa', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.get('/api/orders/:id', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await orderService.getDetail(params.id, user.id);
      sendSuccess(res, 200, 'Detail pesanan berhasil diambil', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/orders/:id/simulate-pay', async ({ req, params, res }) => {
    if (process.env.NODE_ENV === 'production') {
      sendError(
        res,
        403,
        'Simulasi pembayaran dinonaktifkan di mode production',
        'FORBIDDEN'
      );
      return;
    }
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const result = await orderService.simulatePay(params.id, user.id);
      if (result.alreadyPaid) {
        sendSuccess(res, 200, 'Pesanan sudah berstatus PAID', {
          order: result.order,
          orders: result.orders,
        });
        return;
      }
      sendSuccess(res, 200, 'Pembayaran berhasil dikonfirmasi (Atomic DB)', {
        order: result.order,
        orders: result.orders,
        entitlement_granted: true,
      });
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/payments/midtrans-webhook', async ({ body, res }) => {
    try {
      const result = await orderService.handleMidtransWebhook(body);
      sendSuccess(res, 200, 'Webhook Midtrans diproses', result);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
