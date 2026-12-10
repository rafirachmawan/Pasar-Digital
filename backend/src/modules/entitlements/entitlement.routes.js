import { query as dbQuery } from '../../core/db.js';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { getSignedDownloadUrl } from '../../core/storage.js';

export function registerEntitlementRoutes(router) {
  router.get('/api/entitlements', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const result = await dbQuery(
      `SELECT ue.id, ue.user_id, ue.product_id, ue.order_id, ue.granted_at,
              p.store_id, s.name AS store_name, s.logo_url AS store_logo,
              p.category_id, p.title, p.description, p.price, p.file_format,
              p.file_size_mb, p.file_key, p.preview_urls
       FROM user_entitlements ue
       JOIN products p ON p.id = ue.product_id
       JOIN stores s ON s.id = p.store_id
       WHERE ue.user_id = $1
       ORDER BY ue.granted_at DESC`,
      [user.id]
    );

    const items = result.rows.map((row) => ({
      id: row.id,
      user_id: row.user_id,
      product_id: row.product_id,
      order_id: row.order_id,
      granted_at: row.granted_at,
      product: {
        id: row.product_id,
        store_id: row.store_id,
        store_name: row.store_name,
        store_logo: row.store_logo,
        category_id: row.category_id,
        title: row.title,
        description: row.description,
        price: row.price,
        file_format: row.file_format,
        file_size_mb: row.file_size_mb,
        file_key: row.file_key,
        preview_urls: row.preview_urls,
      },
    }));

    sendSuccess(res, 200, 'Koleksi produk berhasil diambil', items);
  });

  router.get('/api/entitlements/:productId/download-url', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const result = await dbQuery(
      `SELECT p.id, p.title, p.file_format, p.file_size_mb, p.file_key
       FROM user_entitlements ue
       JOIN products p ON p.id = ue.product_id
       WHERE ue.user_id = $1 AND ue.product_id = $2
       LIMIT 1`,
      [user.id, params.productId]
    );

    const product = result.rows[0];
    if (!product) {
      sendError(res, 403, 'Anda tidak memiliki hak akses untuk produk ini', 'FORBIDDEN_ENTITLEMENT');
      return;
    }

    const signedUrl = await getSignedDownloadUrl(product.file_key, 300);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    sendSuccess(res, 200, 'Temporary Signed URL berhasil dibuat (Neon Object Storage)', {
      product_id: product.id,
      title: product.title,
      file_format: product.file_format,
      file_size_mb: product.file_size_mb,
      signed_url: signedUrl,
      expires_at: expiresAt,
    });
  });
}
