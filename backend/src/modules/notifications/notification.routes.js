import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { notificationRepository } from './notification.repository.js';

export function registerNotificationRoutes(router) {
  router.get('/api/notifications', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const items = await notificationRepository.findByUserId(user.id);
    sendSuccess(res, 200, 'Daftar notifikasi berhasil diambil', items);
  });

  router.post('/api/notifications/read-all', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    await notificationRepository.markAllRead(user.id);
    sendSuccess(res, 200, 'Semua notifikasi ditandai sudah dibaca', {
      read_all: true,
    });
  });

  router.post('/api/notifications/push-token', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const token = String(body?.token || '').trim();
    const platform = String(body?.platform || 'android').trim().slice(0, 20);
    if (!token) {
      sendError(res, 400, 'Token notifikasi wajib diisi', 'VALIDATION_ERROR');
      return;
    }
    await notificationRepository.savePushToken(user.id, token, platform);
    sendSuccess(res, 200, 'Push token berhasil didaftarkan', { registered: true });
  });

  router.delete('/api/notifications/push-token', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    await notificationRepository.deletePushToken(user.id, body?.token ? String(body.token) : null);
    sendSuccess(res, 200, 'Push token berhasil dihapus', { removed: true });
  });
}
