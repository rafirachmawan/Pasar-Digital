import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { affiliateService } from './affiliate.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerAffiliateRoutes(router) {
  router.get('/api/affiliate/me', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const data = await affiliateService.getDashboard(user.id);
    sendSuccess(res, 200, 'Dashboard affiliate berhasil diambil', data);
  });

  router.get('/api/affiliate/links/:productId', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const link = await affiliateService.getMyLinkForProduct(user.id, params.productId);
    sendSuccess(res, 200, 'Status affiliate produk diambil', { link });
  });

  router.post('/api/affiliate/links', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const link = await affiliateService.joinProductAffiliate(user.id, body?.product_id);
      sendSuccess(res, 201, 'Kode affiliate berhasil dibuat', link);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/affiliate/validate', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const info = await affiliateService.validateCodeForCheckout(
        user.id,
        body?.code,
        body?.product_ids
      );
      sendSuccess(res, 200, 'Kode affiliate valid', info);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
