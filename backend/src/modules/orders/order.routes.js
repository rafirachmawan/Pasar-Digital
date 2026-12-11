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
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const result = await orderService.simulatePay(params.id, user.id);
      if (result.alreadyPaid) {
        sendSuccess(res, 200, 'Pesanan sudah berstatus PAID', { order: result.order });
        return;
      }
      sendSuccess(res, 200, 'Pembayaran berhasil dikonfirmasi (Atomic DB)', {
        order: result.order,
        entitlement_granted: true,
      });
    } catch (err) {
      handleErr(res, err);
    }
  });
}
