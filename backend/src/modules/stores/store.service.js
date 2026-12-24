import {
  refreshPublicImageUrl,
  refreshPublicImageUrls,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { storeRepository } from './store.repository.js';

export const storeService = {
  async getDashboard(userId) {
    const store = await storeRepository.findByUserId(userId);
    if (!store) {
      throw new ServiceError(404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
    }

    const [products, activePromos, sales] = await Promise.all([
      storeRepository.findProductsByStoreId(store.id, false),
      storeRepository.countActivePromos(store.id),
      storeRepository.findSalesByStoreId(store.id),
    ]);

    const totalSales = sales.filter((s) => s.status === 'PAID').length;
    const freshLogo = await refreshPublicImageUrl(store.logo_url);
    const freshProducts = await Promise.all(
      products.map(async (p) => ({
        ...p,
        store_name: store.name,
        store_logo: freshLogo,
        preview_urls: await refreshPublicImageUrls(p.preview_urls),
      }))
    );

    return {
      store: { ...store, logo_url: freshLogo },
      total_products: products.length,
      active_promos: activePromos,
      total_sales: totalSales,
      sales,
      products: freshProducts,
    };
  },

  async getPublicProfile(storeId, viewerUserId = null) {
    const store = await storeRepository.findPublicById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }

    const [products, followerStats] = await Promise.all([
      storeRepository.findProductsByStoreId(store.id, true),
      storeRepository.getFollowerStats(store.id, viewerUserId),
    ]);
    const freshLogo = await refreshPublicImageUrl(store.logo_url);
    const freshProducts = await Promise.all(
      products.map(async (p) => ({
        ...p,
        store_name: store.name,
        store_logo: freshLogo,
        preview_urls: await refreshPublicImageUrls(p.preview_urls),
      }))
    );

    return {
      store: {
        ...store,
        logo_url: freshLogo,
        follower_count: followerStats.follower_count,
        is_following: followerStats.is_following,
      },
      products: freshProducts,
    };
  },

  async createStore(userId, body) {
    const exists = await storeRepository.existsByUserId(userId);
    if (exists) {
      throw new ServiceError(400, 'Akun Anda sudah memiliki toko', 'STORE_ALREADY_EXISTS');
    }

    const { name, description, bank_name, account_number, account_holder } = body || {};
    if (!name || !bank_name || !account_number || !account_holder) {
      throw new ServiceError(
        400,
        'Nama toko dan data rekening bank wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const baseSlug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug || 'toko'}-${Date.now().toString().slice(-4)}`;
    const id = `store_${Date.now()}`;
    const logoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;

    return storeRepository.createStoreAndUpgradeUser({
      id,
      userId,
      name: String(name).trim(),
      slug,
      description: String(description || '').trim(),
      logoUrl,
      bankInfo: { bank_name, account_number, account_holder },
    });
  },

  async updateMyStore(userId, body) {
    const store = await storeRepository.findByUserId(userId);
    if (!store) {
      throw new ServiceError(404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
    }

    const { name, description, bank_name, account_number, account_holder } =
      body || {};
    const existingBank = store.bank_info || {};
    const nextBank =
      bank_name || account_number || account_holder
        ? {
            bank_name: bank_name || existingBank.bank_name || '',
            account_number: account_number || existingBank.account_number || '',
            account_holder: account_holder || existingBank.account_holder || '',
          }
        : null;

    return storeRepository.updateStoreByUserId(userId, {
      name: name !== undefined ? String(name).trim() : null,
      description: description !== undefined ? String(description).trim() : null,
      bankInfo: nextBank,
    });
  },

  async toggleFollow(storeId, userId) {
    const store = await storeRepository.findPublicById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }
    return storeRepository.toggleFollow(storeId, userId);
  },
};
