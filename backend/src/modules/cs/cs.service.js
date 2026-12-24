import {
  getSignedDownloadUrl,
  refreshPublicImageUrl,
  uploadObject,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { csRepository } from './cs.repository.js';

async function uploadCsImage(prefix, imageBase64) {
  const cleanB64 = String(imageBase64 || '')
    .replace(/^data:image\/\w+;base64,/, '')
    .trim();
  if (!cleanB64) return null;
  const key = `cs/${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
  await uploadObject(key, Buffer.from(cleanB64, 'base64'), 'image/jpeg');
  return getSignedDownloadUrl(key, 604800);
}

async function refreshCsMessages(rows) {
  return Promise.all(
    rows.map(async (r) => ({
      ...r,
      image_url: await refreshPublicImageUrl(r.image_url),
    }))
  );
}

export const csService = {
  async getMyMessages(userId) {
    const rows = await csRepository.findMessagesByUserId(userId);
    return refreshCsMessages(rows);
  },

  async sendUserMessage(userId, messageText, imageBase64 = null) {
    const clean = String(messageText || '').trim();
    const imageUrl = await uploadCsImage(`user_${userId}`, imageBase64);
    if (!clean && !imageUrl) {
      throw new ServiceError(400, 'Pesan atau gambar CS tidak boleh kosong', 'VALIDATION_ERROR');
    }
    const storeId = await csRepository.findStoreIdByUserId(userId);
    return csRepository.createMessage({
      id: `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      storeId,
      senderRole: 'USER',
      message: clean || '📷 Lampiran gambar',
      imageUrl,
      isReadByAdmin: false,
    });
  },

  async listAdminThreads() {
    const rows = await csRepository.listThreadsForAdmin();
    return Promise.all(
      rows.map(async (r) => ({
        ...r,
        user_avatar: await refreshPublicImageUrl(r.user_avatar),
        store_logo: await refreshPublicImageUrl(r.store_logo),
      }))
    );
  },

  async getAdminThreadMessages(userId) {
    await csRepository.markReadByAdmin(userId);
    const rows = await csRepository.findMessagesByUserId(userId);
    return refreshCsMessages(rows);
  },

  async replyFromAdmin(userId, messageText, imageBase64 = null) {
    const clean = String(messageText || '').trim();
    const imageUrl = await uploadCsImage(`admin_${userId}`, imageBase64);
    if (!clean && !imageUrl) {
      throw new ServiceError(400, 'Balasan atau gambar CS tidak boleh kosong', 'VALIDATION_ERROR');
    }
    const storeId = await csRepository.findStoreIdByUserId(userId);
    const created = await csRepository.createMessage({
      id: `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      storeId,
      senderRole: 'ADMIN',
      message: clean || '📷 Lampiran gambar',
      imageUrl,
      isReadByAdmin: true,
    });

    await notificationRepository
      .create({
        userId,
        title: 'Balasan CS Digimart',
        body: clean ? clean.slice(0, 120) : 'CS mengirimkan lampiran gambar',
        type: 'CS',
      })
      .catch(() => {});

    return created;
  },
};
