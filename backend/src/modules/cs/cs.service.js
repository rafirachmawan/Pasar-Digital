import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { csRepository } from './cs.repository.js';

export const csService = {
  async getMyMessages(userId) {
    return csRepository.findMessagesByUserId(userId);
  },

  async sendUserMessage(userId, messageText) {
    const clean = String(messageText || '').trim();
    if (!clean) {
      throw new ServiceError(400, 'Pesan CS tidak boleh kosong', 'VALIDATION_ERROR');
    }
    const storeId = await csRepository.findStoreIdByUserId(userId);
    return csRepository.createMessage({
      id: `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      storeId,
      senderRole: 'USER',
      message: clean,
      isReadByAdmin: false,
    });
  },

  async listAdminThreads() {
    return csRepository.listThreadsForAdmin();
  },

  async getAdminThreadMessages(userId) {
    await csRepository.markReadByAdmin(userId);
    return csRepository.findMessagesByUserId(userId);
  },

  async replyFromAdmin(userId, messageText) {
    const clean = String(messageText || '').trim();
    if (!clean) {
      throw new ServiceError(400, 'Balasan CS tidak boleh kosong', 'VALIDATION_ERROR');
    }
    const storeId = await csRepository.findStoreIdByUserId(userId);
    const created = await csRepository.createMessage({
      id: `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      storeId,
      senderRole: 'ADMIN',
      message: clean,
      isReadByAdmin: true,
    });

    await notificationRepository
      .create({
        userId,
        title: 'Balasan CS Digimart',
        body: clean.slice(0, 120),
        type: 'CS',
      })
      .catch(() => {});

    return created;
  },
};
