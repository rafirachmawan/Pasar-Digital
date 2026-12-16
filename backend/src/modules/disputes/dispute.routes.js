import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { disputeService } from './dispute.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerDisputeRoutes(router) {
  router.get('/api/disputes/me', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const rows = await disputeService.listByBuyer(user.id);
    sendSuccess(res, 200, 'Daftar komplain berhasil diambil', rows);
  });

  router.post('/api/orders/:id/dispute', async ({ req, params, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const created = await disputeService.submitDispute(user.id, params.id, body || {});
      sendSuccess(res, 201, 'Komplain berhasil dikirim ke Super Admin', created);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
