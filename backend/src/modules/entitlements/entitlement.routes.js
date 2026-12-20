import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { entitlementService } from './entitlement.service.js';

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerEntitlementRoutes(router) {
  router.get('/api/entitlements', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const items = await entitlementService.listByUser(user.id);
    sendSuccess(res, 200, 'Koleksi produk berhasil diambil', items);
  });

  router.get('/api/entitlements/:productId/download-url', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await entitlementService.createDownloadUrl(user.id, params.productId);
      sendSuccess(res, 200, 'Temporary Signed URL berhasil dibuat (Neon Object Storage)', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.get('/api/entitlements/:productId/pdf-stream', async ({ req, params, query, res }) => {
    if (!req.headers.authorization && query?.token) {
      req.headers.authorization = `Bearer ${String(query.token)}`;
    }
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const pdfBytes = await entitlementService.fetchEntitledPdfBytes(user.id, params.productId);
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Length': pdfBytes.length,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'private, max-age=300',
      });
      res.end(pdfBytes);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
