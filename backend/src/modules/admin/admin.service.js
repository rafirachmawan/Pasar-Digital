import { signJwt } from '../../core/auth_middleware.js';
import {
  createMidtransIrisPayout,
  isMidtransIrisConfigured,
} from '../../core/midtrans.js';
import { hashPassword } from '../../core/password.js';
import { uploadObject } from '../../core/storage.js';
import {
  refreshPublicImageUrl,
  refreshPublicImageUrls,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { disputeRepository } from '../disputes/dispute.repository.js';
import { notificationRepository } from '../notifications/notification.repository.js';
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

  async listStores() {
    const stores = await adminRepository.findAllStoresWithProducts();
    return Promise.all(
      stores.map(async (s) => ({
        ...s,
        logo_url: await refreshPublicImageUrl(s.logo_url),
        products: Array.isArray(s.products)
          ? await Promise.all(
              s.products.map(async (p) => ({
                ...p,
                preview_urls: await refreshPublicImageUrls(p.preview_urls),
              }))
            )
          : s.products,
      }))
    );
  },

  async resetStoreOwnerPassword(storeId, rawPassword) {
    const password = String(rawPassword || '').trim();
    if (password.length < 6) {
      throw new ServiceError(
        400,
        'Password minimal 6 karakter',
        'VALIDATION_ERROR'
      );
    }
    const store = await adminRepository.findStoreById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }
    const updated = await adminRepository.updateUserPasswordHash(
      store.user_id,
      hashPassword(password)
    );
    return {
      store_id: store.id,
      store_name: store.name,
      email: updated?.email || null,
    };
  },

  async createStoreProduct(storeId, body) {
    const store = await adminRepository.findStoreById(storeId);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }

    const { title, description, price, category_id, file_format } = body || {};
    if (!title || !price || !category_id || !file_format) {
      throw new ServiceError(
        400,
        'Judul, harga, kategori, dan format file wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const id = `prod_${Date.now()}`;
    const formatUpper = String(file_format).toUpperCase();
    const fileKey = `stores/${store.id}/${id}.${formatUpper.toLowerCase()}`;
    await uploadObject(
      fileKey,
      Buffer.from(
        `Digimart Product Asset\nStore: ${store.name}\nTitle: ${String(title).trim()}\nFormat: ${formatUpper}\n`,
        'utf8'
      ),
      'text/plain; charset=utf-8'
    );

    return adminRepository.createProductForStore({
      id,
      storeId: store.id,
      categoryId: String(category_id),
      title: String(title).trim(),
      description: String(description || '').trim(),
      price: Number(price),
      fileFormat: formatUpper,
      fileSizeMb: 2.5,
      fileKey,
      previewUrls: [`https://picsum.photos/seed/${id}/800/600`],
    });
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
    const storeOwner = await adminRepository.findStoreOwnerByStoreId(updated.store_id);
    if (storeOwner?.user_id) {
      const feeAmount = Number(updated.fee_amount || 0);
      const netAmount =
        feeAmount > 0 ? Number(updated.net_amount || 0) : Number(updated.amount);
      const detail =
        feeAmount > 0
          ? `Nominal Rp${Number(updated.amount).toLocaleString('id-ID')} (fee aplikasi 3% Rp${feeAmount.toLocaleString('id-ID')}, ditransfer bersih Rp${netAmount.toLocaleString('id-ID')})`
          : `Penarikan saldo Rp${Number(updated.amount).toLocaleString('id-ID')}`;
      await notificationRepository
        .create({
          userId: storeOwner.user_id,
          title: 'Penarikan Dana Disetujui',
          body: `${detail} untuk ${storeOwner.name} telah ditransfer (Ref: ${proof}).`,
          type: 'WALLET',
        })
        .catch(() => {});
    }
    return updated;
  },

  async rejectWithdraw(id) {
    const updated = await adminRepository.rejectWithdrawAtomic(id);
    if (!updated) {
      throw new ServiceError(400, 'Withdraw tidak ditemukan atau sudah diproses', 'ALREADY_PROCESSED');
    }
    const storeOwner = await adminRepository.findStoreOwnerByStoreId(updated.store_id);
    if (storeOwner?.user_id) {
      await notificationRepository
        .create({
          userId: storeOwner.user_id,
          title: 'Penarikan Dana Ditolak',
          body: `Penarikan saldo Rp${Number(updated.amount).toLocaleString('id-ID')} untuk ${storeOwner.name} ditolak dan saldo telah dikembalikan.`,
          type: 'WALLET',
        })
        .catch(() => {});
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
    const rows = await adminRepository.findAllProductsForModeration();
    return Promise.all(
      rows.map(async (p) => ({
        ...p,
        preview_urls: await refreshPublicImageUrls(p.preview_urls),
      }))
    );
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

  async listPrioritySubscriptions() {
    const rows = await adminRepository.findAllPrioritySubscriptions();
    return Promise.all(
      rows.map(async (sub) => ({
        ...sub,
        banner_url: await refreshPublicImageUrl(sub.banner_url),
      }))
    );
  },

  async togglePrioritySubscription(id) {
    const updated = await adminRepository.togglePrioritySubscription(id);
    if (!updated) {
      throw new ServiceError(404, 'Langganan banner tidak ditemukan', 'NOT_FOUND');
    }
    return updated;
  },

  async createPrioritySubscription(body) {
    const { store_id, target_product_id = null, title, banner_url, duration_days = 7 } =
      body || {};
    if (!store_id || !title) {
      throw new ServiceError(
        400,
        'Toko dan judul banner wajib diisi',
        'VALIDATION_ERROR'
      );
    }
    const store = await adminRepository.findStoreById(store_id);
    if (!store) {
      throw new ServiceError(404, 'Toko tidak ditemukan', 'STORE_NOT_FOUND');
    }

    const startDate = new Date();
    const endDate = new Date(
      startDate.getTime() + Number(duration_days || 7) * 24 * 60 * 60 * 1000
    );
    const id = `prio_${Date.now()}`;
    return adminRepository.createPrioritySubscription({
      id,
      storeId: store.id,
      title: String(title).trim(),
      bannerUrl: banner_url || `https://picsum.photos/seed/${id}/1200/500`,
      targetProductId: target_product_id || null,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    });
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

  async listTransactions(statusFilter) {
    const normalized = statusFilter ? String(statusFilter).trim().toUpperCase() : 'ALL';
    return adminRepository.findAllTransactions(normalized);
  },

  async listDisputes() {
    return disputeRepository.findAllForAdmin();
  },

  async resolveDispute(id, body) {
    const action = String(body?.action || '').trim().toUpperCase();
    const adminNote = String(body?.admin_note || '').trim();
    if (!['REFUND', 'REJECT'].includes(action)) {
      throw new ServiceError(400, 'Aksi resolusi harus REFUND atau REJECT', 'VALIDATION_ERROR');
    }

    const resolved = await disputeRepository.resolveAtomic(id, action, adminNote);
    if (!resolved) {
      throw new ServiceError(400, 'Komplain tidak ditemukan atau sudah diproses', 'ALREADY_PROCESSED');
    }

    const { dispute, meta } = resolved;
    if (action === 'REFUND') {
      await Promise.all([
        notificationRepository
          .create({
            userId: meta.buyer_id,
            title: 'Komplain Disetujui & Dana Dikembalikan',
            body: `Komplain produk "${meta.product_title}" disetujui. Status pesanan diubah menjadi REFUNDED.${adminNote ? ` Catatan: ${adminNote}` : ''}`,
            type: 'DISPUTE',
          })
          .catch(() => {}),
        meta.store_owner_id
          ? notificationRepository
              .create({
                userId: meta.store_owner_id,
                title: 'Pengembalian Dana Komplain',
                body: `Komplain pada "${meta.product_title}" disetujui Super Admin. Saldo toko dikurangi Rp${Number(meta.amount).toLocaleString('id-ID')}.`,
                type: 'DISPUTE',
              })
              .catch(() => {})
          : Promise.resolve(),
      ]);
    } else if (meta.buyer_id) {
      await notificationRepository
        .create({
          userId: meta.buyer_id,
          title: 'Komplain Ditolak',
          body: `Komplain produk "${meta.product_title}" ditolak oleh Super Admin.${adminNote ? ` Alasan: ${adminNote}` : ''}`,
          type: 'DISPUTE',
        })
        .catch(() => {});
    }

    return dispute;
  },

  async getAppWallet() {
    const summary = await adminRepository.getAppWalletSummary();
    return {
      ...summary,
      iris_configured: isMidtransIrisConfigured(),
      gateway_mode: isMidtransIrisConfigured()
        ? process.env.MIDTRANS_IS_PRODUCTION === 'true'
          ? 'MIDTRANS_IRIS_PRODUCTION'
          : 'MIDTRANS_IRIS_SANDBOX'
        : 'MIDTRANS_SANDBOX_SIM',
    };
  },

  async withdrawAppBalance(body) {
    const amount = Math.round(Number(body?.amount || 0));
    const bankName = String(body?.bank_name || '').trim();
    const accountNumber = String(body?.account_number || '').trim();
    const accountHolder = String(body?.account_holder || '').trim();
    const notes = String(body?.notes || '').trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ServiceError(400, 'Nominal penarikan tidak valid', 'VALIDATION_ERROR');
    }
    if (!bankName || !accountNumber || !accountHolder) {
      throw new ServiceError(
        400,
        'Bank tujuan, nomor rekening, dan nama pemilik wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const summary = await adminRepository.getAppWalletSummary();
    if (amount > summary.available_balance) {
      throw new ServiceError(
        400,
        `Saldo aplikasi tidak mencukupi (tersedia Rp${summary.available_balance.toLocaleString('id-ID')})`,
        'INSUFFICIENT_APP_BALANCE'
      );
    }

    const id = `awd_${Date.now()}`;
    let payoutRes;
    try {
      payoutRes = await createMidtransIrisPayout({
        id,
        amount,
        bankName,
        accountNumber,
        accountHolder,
        notes: notes || `Penarikan Saldo Aplikasi Digimart (${id})`,
      });
    } catch (err) {
      throw new ServiceError(
        502,
        err instanceof Error ? err.message : 'Gagal menghubungi Midtrans Iris Payout',
        'PAYOUT_GATEWAY_ERROR'
      );
    }

    const created = await adminRepository.createAppWithdraw({
      id,
      amount,
      bankName: bankName.toUpperCase(),
      accountNumber,
      accountHolder,
      notes,
      status: payoutRes.status,
      gatewayProvider: payoutRes.gatewayProvider,
      gatewayReference: payoutRes.gatewayReference,
      gatewayResponse: payoutRes.rawResponse,
    });

    const nextSummary = await this.getAppWallet();
    return {
      withdraw: created,
      wallet: nextSummary,
    };
  },
};
