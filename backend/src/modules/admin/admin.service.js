import { signJwt } from '../../core/auth_middleware.js';
import { ServiceError } from '../auth/auth.service.js';
import { adminRepository } from './admin.repository.js';

export const adminService = {
  async login(emailInput, passcodeInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const passcode = String(passcodeInput || '');
    const expectedPasscode = process.env.ADMIN_PASSCODE || 'admin123';

    if (!email || passcode !== expectedPasscode) {
      throw new ServiceError(401, 'Email atau passcode Super Admin salah', 'INVALID_CREDENTIALS');
    }

    const admin = await adminRepository.findAdminByEmail(email);
    if (!admin) {
      throw new ServiceError(403, 'Akun tidak memiliki hak akses Super Admin', 'ADMIN_REQUIRED');
    }

    return {
      token: signJwt(admin),
      user: admin,
    };
  },

  async getOverview() {
    return adminRepository.getOverviewStats();
  },

  async listWithdraws() {
    return adminRepository.findAllWithdraws();
  },

  async approveWithdraw(id, transferProof) {
    const proof = String(transferProof || 'TRF-MANUAL-OK').trim();
    const updated = await adminRepository.approveWithdraw(id, proof);
    if (!updated) {
      throw new ServiceError(400, 'Withdraw tidak ditemukan atau sudah diproses', 'ALREADY_PROCESSED');
    }
    return updated;
  },

  async rejectWithdraw(id) {
    const updated = await adminRepository.rejectWithdrawAtomic(id);
    if (!updated) {
      throw new ServiceError(400, 'Withdraw tidak ditemukan atau sudah diproses', 'ALREADY_PROCESSED');
    }
    return updated;
  },

  async listCategories() {
    return adminRepository.findAllCategories();
  },

  async createCategory(body) {
    const name = String(body?.name || '').trim();
    if (!name) {
      throw new ServiceError(400, 'Nama kategori wajib diisi', 'VALIDATION_ERROR');
    }
    const id = String(body?.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const existing = await adminRepository.findCategoryById(id);
    if (existing) {
      throw new ServiceError(400, 'ID kategori sudah ada', 'CATEGORY_EXISTS');
    }
    return adminRepository.createCategory(id, name);
  },

  async deleteCategory(id) {
    if (id === 'all') {
      throw new ServiceError(400, 'Kategori "Semua" tidak dapat dihapus', 'FORBIDDEN');
    }
    const deleted = await adminRepository.deleteCategory(id);
    if (!deleted) {
      throw new ServiceError(404, 'Kategori tidak ditemukan', 'NOT_FOUND');
    }
    return deleted;
  },

  async listProducts() {
    return adminRepository.findAllProductsForModeration();
  },

  async toggleProduct(id) {
    const product = await adminRepository.toggleProductActive(id);
    if (!product) {
      throw new ServiceError(404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
    }
    return product;
  },

  async listPriorityPackages() {
    return adminRepository.findAllPriorityPackages();
  },

  async updatePriorityPackage(id, body) {
    const updated = await adminRepository.updatePriorityPackage(id, {
      name: body?.name !== undefined ? String(body.name).trim() : null,
      price: body?.price !== undefined ? Number(body.price) : null,
      durationDays: body?.duration_days !== undefined ? Number(body.duration_days) : null,
      description: body?.description !== undefined ? String(body.description).trim() : null,
    });
    if (!updated) {
      throw new ServiceError(404, 'Paket tidak ditemukan', 'PACKAGE_NOT_FOUND');
    }
    return updated;
  },

  async getAppVersion() {
    return adminRepository.findLatestAppVersion();
  },

  async updateAppVersion(body) {
    return adminRepository.updateAppVersion({
      versionCode: body?.version_code !== undefined ? Number(body.version_code) : null,
      latestVersion: body?.latest_version !== undefined ? String(body.latest_version).trim() : null,
      apkUrl: body?.apk_url !== undefined ? String(body.apk_url).trim() : null,
      isForceUpdate: body?.is_force_update !== undefined ? Boolean(body.is_force_update) : null,
      changelog: body?.changelog !== undefined ? String(body.changelog).trim() : null,
    });
  },
};
