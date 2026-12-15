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

    const resolvedBannerUrl = banner_base64
      ? `data:image/jpeg;base64,${banner_base64}`
      : banner_url || 'https://picsum.photos/seed/newpromo/1200/500';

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
