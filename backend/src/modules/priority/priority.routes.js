import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { priorityService } from './priority.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerPriorityRoutes(router) {
  router.get('/api/priority/packages', async ({ res }) => {
    const items = await priorityService.listPackages();
    sendSuccess(res, 200, 'Daftar paket Toko Prioritas berhasil diambil', items);
  });

  router.post('/api/priority/subscribe', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const subscription = await priorityService.subscribe(user.id, body);
      sendSuccess(res, 201, 'Paket Toko Prioritas berhasil diaktifkan', subscription);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
