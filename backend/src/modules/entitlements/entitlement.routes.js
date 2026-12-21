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
      const fileBytes = await entitlementService.fetchEntitledPdfBytes(user.id, params.productId);
      let contentType = 'application/pdf';
      if (fileBytes.length >= 4) {
        if (fileBytes[0] === 0xff && fileBytes[1] === 0xd8 && fileBytes[2] === 0xff) {
          contentType = 'image/jpeg';
        } else if (
          fileBytes[0] === 0x89 &&
          fileBytes[1] === 0x50 &&
          fileBytes[2] === 0x4e &&
          fileBytes[3] === 0x47
        ) {
          contentType = 'image/png';
        } else if (
          fileBytes.length >= 12 &&
          fileBytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
          fileBytes.subarray(8, 12).toString('ascii') === 'WEBP'
        ) {
          contentType = 'image/webp';
        }
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': fileBytes.length,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'private, max-age=300',
      });
      res.end(fileBytes);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
