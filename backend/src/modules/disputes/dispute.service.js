import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { disputeRepository } from './dispute.repository.js';

export const disputeService = {
  async listByBuyer(buyerId) {
    return disputeRepository.findByBuyerId(buyerId);
  },

  async submitDispute(buyerId, orderId, { reason, description }) {
    const cleanReason = String(reason || '').trim();
    const cleanDesc = String(description || '').trim();
    if (!cleanReason || !cleanDesc) {
      throw new ServiceError(
        400,
        'Alasan dan kronologi komplain wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const order = await disputeRepository.findOrderForDispute(orderId, buyerId);
    if (!order) {
      throw new ServiceError(404, 'Pesanan tidak ditemukan', 'ORDER_NOT_FOUND');
    }
    if (order.status !== 'PAID') {
      throw new ServiceError(
        400,
        'Komplain hanya dapat diajukan untuk pesanan yang sudah dibayar',
        'ORDER_NOT_PAID'
      );
    }

    const existing = await disputeRepository.findByOrderId(orderId);
    if (existing) {
      throw new ServiceError(
        400,
        'Komplain untuk pesanan ini sudah pernah diajukan',
        'DISPUTE_EXISTS'
      );
    }

    const created = await disputeRepository.create({
      id: `dsp_${Date.now()}`,
      orderId,
      buyerId,
      storeId: order.store_id,
      reason: cleanReason,
      description: cleanDesc,
    });

    if (order.store_owner_id) {
      await notificationRepository
        .create({
          userId: order.store_owner_id,
          title: 'Komplain Pembeli Masuk',
          body: `Pembeli mengajukan komplain pada produk "${order.product_title}" (${cleanReason}).`,
          type: 'DISPUTE',
        })
        .catch(() => {});
    }

    return created;
  },
};
