import { requireAdmin } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { adminService } from './admin.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerAdminRoutes(router) {
  router.post('/api/admin/login', async ({ body, res }) => {
    try {
      const result = await adminService.login(body.email, body.passcode);
      sendSuccess(res, 200, 'Login Super Admin berhasil', result);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.get('/api/admin/overview', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const data = await adminService.getOverview();
    sendSuccess(res, 200, 'Ringkasan admin berhasil diambil', data);
  });

  // --- Daftar Toko & Produk ---
  router.get('/api/admin/stores', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const stores = await adminService.listStores();
    sendSuccess(res, 200, 'Daftar toko dan produk berhasil diambil', stores);
  });

  router.post('/api/admin/stores/:storeId/products', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const created = await adminService.createStoreProduct(params.storeId, body);
      sendSuccess(res, 201, 'Produk berhasil ditambahkan ke toko', created);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/admin/stores/:storeId/reset-password', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const result = await adminService.resetStoreOwnerPassword(
        params.storeId,
        body.password
      );
      sendSuccess(res, 200, 'Password login toko berhasil diperbarui', result);
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Approval Withdraw ---
  router.get('/api/admin/withdraws', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listWithdraws();
    sendSuccess(res, 200, 'Daftar permintaan withdraw berhasil diambil', rows);
  });

  router.post('/api/admin/withdraws/:id/approve', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const updated = await adminService.approveWithdraw(params.id, body.transfer_proof);
      sendSuccess(res, 200, 'Withdraw disetujui dan ditandai COMPLETED', updated);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/admin/withdraws/:id/reject', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const updated = await adminService.rejectWithdraw(params.id);
      sendSuccess(res, 200, 'Withdraw ditolak dan saldo dikembalikan ke toko', updated);
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Kelola Kategori ---
  router.get('/api/admin/categories', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listCategories();
    sendSuccess(res, 200, 'Daftar kategori berhasil diambil', rows);
  });

  router.post('/api/admin/categories', async ({ req, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const created = await adminService.createCategory(body);
      sendSuccess(res, 201, 'Kategori berhasil ditambahkan', created);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.delete('/api/admin/categories/:id', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const deleted = await adminService.deleteCategory(params.id);
      sendSuccess(res, 200, 'Kategori berhasil dihapus', deleted);
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Moderasi Produk ---
  router.get('/api/admin/products', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listProducts();
    sendSuccess(res, 200, 'Daftar produk moderasi berhasil diambil', rows);
  });

  router.post('/api/admin/products/:id/toggle', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const product = await adminService.toggleProduct(params.id);
      sendSuccess(
        res,
        200,
        product.is_active ? 'Produk diaktifkan kembali' : 'Produk dinonaktifkan',
        product
      );
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Paket Harga Toko Prioritas ---
  router.get('/api/admin/priority-packages', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listPriorityPackages();
    sendSuccess(res, 200, 'Daftar paket prioritas berhasil diambil', rows);
  });

  router.get('/api/admin/priority-subscriptions', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listPrioritySubscriptions();
    sendSuccess(res, 200, 'Daftar banner prioritas berhasil diambil', rows);
  });

  router.post('/api/admin/priority-subscriptions', async ({ req, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const created = await adminService.createPrioritySubscription(body);
      sendSuccess(res, 201, 'Banner prioritas berhasil ditambahkan', created);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/admin/priority-subscriptions/:id/toggle', async ({ req, params, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const updated = await adminService.togglePrioritySubscription(params.id);
      sendSuccess(res, 200, 'Status banner prioritas berhasil diperbarui', updated);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/admin/priority-packages/:id', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const updated = await adminService.updatePriorityPackage(params.id, body);
      sendSuccess(res, 200, 'Paket prioritas berhasil diperbarui', updated);
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Kelola Versi .apk ---
  router.get('/api/admin/app-version', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const version = await adminService.getAppVersion();
    sendSuccess(res, 200, 'Konfigurasi versi aplikasi berhasil diambil', version);
  });

  router.post('/api/admin/app-version', async ({ req, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const updated = await adminService.updateAppVersion(body);
    sendSuccess(res, 200, 'Versi .apk terbaru berhasil diperbarui', updated);
  });

  // --- Monitoring Transaksi Midtrans ---
  router.get('/api/admin/transactions', async ({ req, query, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listTransactions(query?.status);
    sendSuccess(res, 200, 'Daftar transaksi berhasil diambil', rows);
  });

  // --- Pusat Komplain & Refund ---
  router.get('/api/admin/disputes', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const rows = await adminService.listDisputes();
    sendSuccess(res, 200, 'Daftar komplain berhasil diambil', rows);
  });

  router.post('/api/admin/disputes/:id/resolve', async ({ req, params, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const resolved = await adminService.resolveDispute(params.id, body);
      sendSuccess(res, 200, 'Resolusi komplain berhasil disimpan', resolved);
    } catch (err) {
      handleErr(res, err);
    }
  });

  // --- Saldo Aplikasi & Tarik via Midtrans Iris ---
  router.get('/api/admin/app-wallet', async ({ req, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const wallet = await adminService.getAppWallet();
    sendSuccess(res, 200, 'Ringkasan saldo aplikasi berhasil diambil', wallet);
  });

  router.post('/api/admin/app-wallet/withdraw', async ({ req, body, res }) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const result = await adminService.withdrawAppBalance(body);
      sendSuccess(res, 201, 'Penarikan saldo aplikasi berhasil diproses', result);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
