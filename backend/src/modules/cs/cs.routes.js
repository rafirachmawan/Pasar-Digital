import { requireAdmin, requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { csService } from './cs.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerCsRoutes(router) {
  // --- Mobile User / Toko ---
  router.get('/api/cs/messages', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const rows = await csService.getMyMessages(user.id);
    sendSuccess(res, 200, 'Riwayat chat CS berhasil diambil', rows);
  });

  router.post('/api/cs/messages', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const created = await csService.sendUserMessage(
        user.id,
        body?.message,
        body?.image_base64
      );
      sendSuccess(res, 201, 'Pesan ke CS berhasil dikirim', created);
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Super Admin CS Console ---
  router.get('/api/admin/cs/threads', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const threads = await csService.listAdminThreads();
    sendSuccess(res, 200, 'Daftar percakapan CS berhasil diambil', threads);
  });

  router.get('/api/admin/cs/threads/:userId/messages', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await csService.getAdminThreadMessages(params.userId);
    sendSuccess(res, 200, 'Pesan CS berhasil diambil', rows);
  });

  router.post('/api/admin/cs/threads/:userId/reply', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const created = await csService.replyFromAdmin(
        params.userId,
        body?.message,
        body?.image_base64
      );
      sendSuccess(res, 201, 'Balasan CS berhasil dikirim', created);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
