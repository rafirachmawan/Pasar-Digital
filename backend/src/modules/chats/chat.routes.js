import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { chatService } from './chat.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerChatRoutes(router) {
  router.get('/api/chats', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const threads = await chatService.listThreads(user.id);
    sendSuccess(res, 200, 'Daftar percakapan berhasil diambil', threads);
  });

  router.get('/api/chats/:storeId/:buyerId', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await chatService.getThreadMessages(
        user.id,
        params.storeId,
        params.buyerId
      );
      sendSuccess(res, 200, 'Riwayat chat berhasil diambil', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/chats/:storeId/send', async ({ req, params, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const msg = await chatService.sendMessage(user.id, params.storeId, body);
      sendSuccess(res, 201, 'Pesan berhasil dikirim', msg);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
