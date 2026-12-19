import crypto from 'node:crypto';
import { ServiceError } from '../auth/auth.service.js';
import { affiliateRepository } from './affiliate.repository.js';

function generateAffiliateCode() {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AFF-${token}`;
}

export const affiliateService = {
  async getDashboard(userId) {
    return affiliateRepository.getDashboard(userId);
  },

  async getMyLinkForProduct(userId, productId) {
    return affiliateRepository.findLinkByUserAndProduct(userId, productId);
  },

  async joinProductAffiliate(userId, productId) {
    const cleanId = String(productId || '').trim();
    if (!cleanId) {
      throw new ServiceError(400, 'ID produk wajib diisi', 'VALIDATION_ERROR');
    }

    const product = await affiliateRepository.findProductForAffiliate(cleanId);
    if (!product || !product.is_active) {
      throw new ServiceError(
        404,
        'Produk tidak ditemukan atau nonaktif',
        'PRODUCT_NOT_FOUND'
      );
    }
    if (product.store_owner_id === userId) {
      throw new ServiceError(
        400,
        'Anda tidak dapat menjadi affiliate untuk produk toko Anda sendiri',
        'CANNOT_AFFILIATE_OWN_PRODUCT'
      );
    }
    if (!product.affiliate_enabled || Number(product.affiliate_commission_pct || 0) <= 0) {
      throw new ServiceError(
        400,
        'Produk ini tidak mengaktifkan program affiliate oleh pemilik toko',
        'AFFILIATE_DISABLED'
      );
    }

    const existing = await affiliateRepository.findLinkByUserAndProduct(userId, cleanId);
    if (existing) {
      return {
        ...existing,
        product_title: product.title,
        commission_pct: Number(product.affiliate_commission_pct),
        estimated_commission: Math.round(
          Number(product.price) * (Number(product.affiliate_commission_pct) / 100)
        ),
      };
    }

    const created = await affiliateRepository.createLink({
      id: `afl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      productId: cleanId,
      code: generateAffiliateCode(),
    });

    return {
      ...created,
      product_title: product.title,
      commission_pct: Number(product.affiliate_commission_pct),
      estimated_commission: Math.round(
        Number(product.price) * (Number(product.affiliate_commission_pct) / 100)
      ),
    };
  },

  async validateCodeForCheckout(buyerId, codeRaw, productIds = []) {
    const code = String(codeRaw || '').trim().toUpperCase();
    if (!code) {
      throw new ServiceError(400, 'Masukkan kode affiliate', 'VALIDATION_ERROR');
    }

    const link = await affiliateRepository.findLinkByCode(code);
    if (!link) {
      throw new ServiceError(404, 'Kode affiliate tidak ditemukan', 'INVALID_AFFILIATE_CODE');
    }
    if (!link.is_active || !link.affiliate_enabled || Number(link.affiliate_commission_pct || 0) <= 0) {
      throw new ServiceError(
        400,
        'Program affiliate untuk produk ini sedang tidak aktif',
        'AFFILIATE_DISABLED'
      );
    }
    if (link.user_id === buyerId) {
      throw new ServiceError(
        400,
        'Anda tidak dapat menggunakan kode affiliate milik sendiri',
        'SELF_AFFILIATE_FORBIDDEN'
      );
    }
    if (link.store_owner_id === link.user_id) {
      throw new ServiceError(400, 'Kode affiliate tidak valid', 'INVALID_AFFILIATE_CODE');
    }
    if (Array.isArray(productIds) && productIds.length > 0 && !productIds.includes(link.product_id)) {
      throw new ServiceError(
        400,
        `Kode ini hanya berlaku untuk produk "${link.product_title}"`,
        'AFFILIATE_PRODUCT_MISMATCH'
      );
    }

    return {
      code: link.code,
      product_id: link.product_id,
      product_title: link.product_title,
      affiliate_name: link.affiliate_name,
      commission_pct: Number(link.affiliate_commission_pct),
    };
  },
};
