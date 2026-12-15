import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { chatRepository } from './chat.repository.js';

export const chatService = {
  async listThreads(userId) {
    return chatRepository.findThreadsForUser(userId);
  },

  async getThreadMessages(userId, storeId, buyerId) {
    const store = await chatRepository.findStoreById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }
    if (buyerId !== userId && store.user_id !== userId) {
      throw new ServiceError(403, 'Akses percakapan ditolak', 'FORBIDDEN');
    }
    const messages = await chatRepository.findMessages(storeId, buyerId);
    return {
      store,
      buyer_id: buyerId,
      messages,
    };
  },

  async sendMessage(userId, storeId, body) {
    const store = await chatRepository.findStoreById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }

    const messageText = String(body?.message || '').trim();
    if (!messageText) {
      throw new ServiceError(400, 'Pesan tidak boleh kosong', 'VALIDATION_ERROR');
    }

    const isSeller = store.user_id === userId;
    const senderRole = isSeller ? 'SELLER' : 'BUYER';
    const buyerId = isSeller ? String(body?.buyer_id || '') : userId;

    if (!buyerId) {
      throw new ServiceError(400, 'Target pembeli wajib diisi', 'VALIDATION_ERROR');
    }

    const saved = await chatRepository.insertMessage({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      storeId: store.id,
      buyerId,
      senderRole,
      message: messageText,
    });

    const recipientUserId = isSeller ? buyerId : store.user_id;
    await notificationRepository
      .create({
        userId: recipientUserId,
        title: isSeller ? `Balasan dari ${store.name}` : `Pesan Baru untuk ${store.name}`,
        body: messageText.slice(0, 120),
        type: 'CHAT',
      })
      .catch(() => {});

    return saved;
  },
};
