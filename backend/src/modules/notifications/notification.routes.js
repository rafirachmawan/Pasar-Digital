import { requireAuth } from '../../core/auth_middleware.js';
import { sendSuccess } from '../../core/response.js';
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
}
