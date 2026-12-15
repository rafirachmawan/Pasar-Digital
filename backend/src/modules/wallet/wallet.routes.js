import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { walletService } from './wallet.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerWalletRoutes(router) {
  router.get('/api/wallet', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await walletService.getWallet(user.id);
      sendSuccess(res, 200, 'Data dompet toko berhasil diambil', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/wallet/withdraw', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const result = await walletService.withdraw(user.id, body.amount);
      sendSuccess(res, 201, 'Permintaan tarik dana berhasil diajukan', result);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
