import {
  getSignedDownloadUrl,
  refreshPublicImageUrl,
  refreshPublicImageUrls,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { entitlementRepository } from './entitlement.repository.js';

export const entitlementService = {
  async listByUser(userId) {
    const rows = await entitlementRepository.findByUserId(userId);
    return Promise.all(
      rows.map(async (row) => {
        const [storeLogo, previewUrls] = await Promise.all([
          refreshPublicImageUrl(row.store_logo),
          refreshPublicImageUrls(row.preview_urls),
        ]);
        return {
          id: row.id,
          user_id: row.user_id,
          product_id: row.product_id,
          order_id: row.order_id,
          granted_at: row.granted_at,
          product: {
            id: row.product_id,
            store_id: row.store_id,
            store_name: row.store_name,
            store_logo: storeLogo,
            category_id: row.category_id,
            title: row.title,
            description: row.description,
            price: row.price,
            file_format: row.file_format,
            file_size_mb: row.file_size_mb,
            file_key: row.file_key,
            preview_urls: previewUrls,
            story_content: row.story_content || null,
            has_story: Boolean(row.story_content && String(row.story_content).trim()),
          },
        };
      })
    );
  },

  async createDownloadUrl(userId, productId) {
    const product = await entitlementRepository.findEntitledProduct(userId, productId);
    if (!product) {
      throw new ServiceError(
        403,
        'Anda tidak memiliki hak akses untuk produk ini',
        'FORBIDDEN_ENTITLEMENT'
      );
    }

    const signedUrl = await getSignedDownloadUrl(product.file_key, 300);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    return {
      product_id: product.id,
      title: product.title,
      file_format: product.file_format,
      file_size_mb: product.file_size_mb,
      signed_url: signedUrl,
      expires_at: expiresAt,
    };
  },

  async fetchEntitledPdfBytes(userId, productId) {
    const product = await entitlementRepository.findEntitledProduct(userId, productId);
    if (!product) {
      throw new ServiceError(
        403,
        'Anda tidak memiliki hak akses untuk produk ini',
        'FORBIDDEN_ENTITLEMENT'
      );
    }
    const signedUrl = await getSignedDownloadUrl(product.file_key, 120);
    const res = await fetch(signedUrl);
    if (!res.ok) {
      throw new ServiceError(502, 'Gagal mengambil file PDF dari storage', 'PDF_FETCH_ERROR');
    }
    return Buffer.from(await res.arrayBuffer());
  },
};
