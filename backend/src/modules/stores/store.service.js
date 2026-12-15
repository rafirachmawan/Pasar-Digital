import { ServiceError } from '../auth/auth.service.js';
import { storeRepository } from './store.repository.js';

export const storeService = {
  async getDashboard(userId) {
    const store = await storeRepository.findByUserId(userId);
    if (!store) {
      throw new ServiceError(404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
    }

    const [products, activePromos] = await Promise.all([
      storeRepository.findProductsByStoreId(store.id, false),
      storeRepository.countActivePromos(store.id),
    ]);

    return {
      store,
      total_products: products.length,
      active_promos: activePromos,
      products: products.map((p) => ({
        ...p,
        store_name: store.name,
        store_logo: store.logo_url,
      })),
    };
  },

  async getPublicProfile(storeId) {
    const store = await storeRepository.findPublicById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }

    const products = await storeRepository.findProductsByStoreId(store.id, true);
    return {
      store,
      products: products.map((p) => ({
        ...p,
        store_name: store.name,
        store_logo: store.logo_url,
      })),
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
};
