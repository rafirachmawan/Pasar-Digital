import {
  getSignedDownloadUrl,
  refreshPublicImageUrl,
  uploadObject,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { chatRepository } from './chat.repository.js';

export const chatService = {
  async listThreads(userId) {
    const rows = await chatRepository.findThreadsForUser(userId);
    return Promise.all(
      rows.map(async (r) => ({
        ...r,
        store_logo: await refreshPublicImageUrl(r.store_logo),
        buyer_avatar: await refreshPublicImageUrl(r.buyer_avatar),
      }))
    );
  },

  async getThreadMessages(userId, storeId, buyerId) {
    const store = await chatRepository.findStoreById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }
    if (buyerId !== userId && store.user_id !== userId) {
      throw new ServiceError(403, 'Akses percakapan ditolak', 'FORBIDDEN');
    }
    const rawMessages = await chatRepository.findMessages(storeId, buyerId);
    const messages = await Promise.all(
      rawMessages.map(async (m) => ({
        ...m,
        image_url: await refreshPublicImageUrl(m.image_url),
      }))
    );
    return {
      store: {
        ...store,
        logo_url: await refreshPublicImageUrl(store.logo_url),
      },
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
    const rawImage = String(body?.image_base64 || '')
      .replace(/^data:image\/\w+;base64,/, '')
      .trim();

    if (!messageText && !rawImage) {
      throw new ServiceError(400, 'Pesan atau gambar tidak boleh kosong', 'VALIDATION_ERROR');
    }

    const isSeller = store.user_id === userId;
    const senderRole = isSeller ? 'SELLER' : 'BUYER';
    const buyerId = isSeller ? String(body?.buyer_id || '') : userId;

    if (!buyerId) {
      throw new ServiceError(400, 'Target pembeli wajib diisi', 'VALIDATION_ERROR');
    }

    let imageUrl = null;
    if (rawImage) {
      const key = `chats/${store.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
      await uploadObject(key, Buffer.from(rawImage, 'base64'), 'image/jpeg');
      imageUrl = await getSignedDownloadUrl(key, 604800);
    }

    const saved = await chatRepository.insertMessage({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      storeId: store.id,
      buyerId,
      senderRole,
      message: messageText || '📷 Lampiran gambar',
      imageUrl,
    });

    const recipientUserId = isSeller ? buyerId : store.user_id;
    await notificationRepository
      .create({
        userId: recipientUserId,
        title: isSeller ? `Balasan dari ${store.name}` : `Pesan Baru untuk ${store.name}`,
        body: messageText ? messageText.slice(0, 120) : 'Mengirim lampiran gambar',
        type: 'CHAT',
      })
      .catch(() => {});

    return saved;
  },
};
