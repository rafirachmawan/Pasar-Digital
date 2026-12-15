import { getSignedDownloadUrl, uploadObject } from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { priorityRepository } from './priority.repository.js';

export const priorityService = {
  async listPackages() {
    return priorityRepository.findAllPackages();
  },

  async subscribe(userId, body) {
    const {
      package_id,
      target_product_id = null,
      title,
      banner_url,
      banner_base64,
      pay_with_balance = false,
    } = body || {};

    const pkg = await priorityRepository.findPackageById(package_id);
    if (!pkg) {
      throw new ServiceError(404, 'Paket prioritas tidak ditemukan', 'PACKAGE_NOT_FOUND');
    }

    let resolvedBannerUrl =
      banner_url || 'https://picsum.photos/seed/newpromo/1200/500';
    if (banner_base64) {
      const bannerKey = `banners/${userId}_${Date.now()}.jpg`;
      await uploadObject(
        bannerKey,
        Buffer.from(String(banner_base64), 'base64'),
        'image/jpeg'
      );
      resolvedBannerUrl = await getSignedDownloadUrl(bannerKey, 604800);
    }

    const result = await priorityRepository.subscribeAtomic({
      userId,
      pkg,
      targetProductId: target_product_id,
      title,
      bannerUrl: resolvedBannerUrl,
      payWithBalance: Boolean(pay_with_balance),
    });

    if (result.noStore) {
      throw new ServiceError(404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
    }
    if (result.insufficient) {
      throw new ServiceError(
        400,
        'Saldo toko tidak cukup untuk membeli paket ini',
        'INSUFFICIENT_BALANCE'
      );
    }

    return result.subscription;
  },
};
