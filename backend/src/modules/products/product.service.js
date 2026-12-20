import {
  getSignedDownloadUrl,
  getSignedUploadUrl,
  uploadObject,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { storeRepository } from '../stores/store.repository.js';
import { productRepository } from './product.repository.js';

export const productService = {
  async list(storeId) {
    return productRepository.findAll(storeId);
  },

  async getDetail(productId) {
    const row = await productRepository.findById(productId);
    if (!row) {
      throw new ServiceError(404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
    }
    return {
      id: row.id,
      store_id: row.store_id,
      store_name: row.store_name,
      store_logo: row.store_logo,
      category_id: row.category_id,
      category_name: row.category_name || row.category_id,
      title: row.title,
      description: row.description,
      price: row.price,
      original_price: row.original_price ? Number(row.original_price) : null,
      file_format: row.file_format,
      file_size_mb: row.file_size_mb,
      file_key: row.file_key,
      preview_urls: row.preview_urls,
      is_active: row.is_active,
      affiliate_enabled: Boolean(row.affiliate_enabled),
      affiliate_commission_pct: Number(row.affiliate_commission_pct || 0),
      has_story: Boolean(row.has_story),
      created_at: row.created_at,
      sold_count: row.sold_count ?? 0,
      rating_avg: row.rating_avg ?? null,
      review_count: row.review_count ?? 0,
      store: {
        id: row.store_id,
        name: row.store_name,
        slug: row.store_slug,
        logo_url: row.store_logo,
      },
    };
  },

  async createPresignedUpload(userId, body) {
    const store = await productRepository.findStoreByUserId(userId);
    if (!store) {
      throw new ServiceError(
        403,
        'Anda harus membuka toko terlebih dahulu',
        'STORE_REQUIRED'
      );
    }

    const { file_format, file_size_mb, file_mime } = body || {};
    const sizeMb = Number(file_size_mb || 0);
    if (sizeMb > 50) {
      throw new ServiceError(
        400,
        'Ukuran file maksimal adalah 50MB',
        'FILE_TOO_LARGE'
      );
    }

    const ext = String(file_format || 'bin')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'bin';
    const contentType = file_mime || 'application/octet-stream';
    const key = `stores/${store.id}/prod_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const signed = await getSignedUploadUrl(key, contentType, 300);
    return {
      upload_url: signed.url,
      method: signed.method || 'PUT',
      headers: signed.headers || { 'Content-Type': contentType },
      file_key: key,
      expires_in: 300,
    };
  },

  async createProduct(userId, body) {
    const store = await productRepository.findStoreByUserId(userId);
    if (!store) {
      throw new ServiceError(
        403,
        'Anda harus membuka toko terlebih dahulu',
        'STORE_REQUIRED'
      );
    }

    const {
      title,
      description,
      price,
      original_price,
      category_id,
      file_format,
      file_size_mb,
      file_key: providedFileKey,
      file_base64,
      file_mime,
      preview_base64,
      preview_base64_list,
      affiliate_enabled,
      affiliate_commission_pct,
      story_content,
    } = body;

    if (!title || !price || !category_id || !file_format) {
      throw new ServiceError(
        400,
        'Judul, harga, kategori, dan format file wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const id = `prod_${Date.now()}`;
    const formatUpper = String(file_format).toUpperCase();
    let fileKey = `stores/${store.id}/${id}.${formatUpper.toLowerCase()}`;
    let calculatedSizeMb = Number(file_size_mb || 4.2);

    if (providedFileKey) {
      const normalizedKey = String(providedFileKey);
      if (!normalizedKey.startsWith(`stores/${store.id}/`)) {
        throw new ServiceError(
          403,
          'Kunci file tidak valid untuk toko Anda',
          'INVALID_FILE_KEY'
        );
      }
      if (calculatedSizeMb > 50) {
        throw new ServiceError(
          400,
          'Ukuran file maksimal adalah 50MB',
          'FILE_TOO_LARGE'
        );
      }
      fileKey = normalizedKey;
    } else {
      const fileBytes = file_base64
        ? Buffer.from(String(file_base64), 'base64')
        : Buffer.from(
            `Digimart Product Asset\nTitle: ${String(title).trim()}\nFormat: ${formatUpper}\n`,
            'utf8'
          );

      calculatedSizeMb = file_base64
        ? Math.max(0.1, Number((fileBytes.length / (1024 * 1024)).toFixed(2)))
        : Number(file_size_mb || 4.2);

      if (calculatedSizeMb > 50) {
        throw new ServiceError(
          400,
          'Ukuran file maksimal adalah 50MB',
          'FILE_TOO_LARGE'
        );
      }

      await uploadObject(
        fileKey,
        fileBytes,
        file_mime || 'application/octet-stream'
      );
    }

    const base64Previews = Array.isArray(preview_base64_list)
      ? preview_base64_list
          .filter((item) => typeof item === 'string' && item.length > 0)
          .slice(0, 5)
      : preview_base64
        ? [String(preview_base64)]
        : [];

    const previewUrls =
      base64Previews.length > 0
        ? await Promise.all(
            base64Previews.map(async (b64, idx) => {
              const previewKey = `stores/${store.id}/previews/${id}_${idx}.jpg`;
              await uploadObject(
                previewKey,
                Buffer.from(b64, 'base64'),
                'image/jpeg'
              );
              return getSignedDownloadUrl(previewKey, 604800);
            })
          )
        : [`https://picsum.photos/seed/${id}/800/600`];

    const numericPrice = Number(price);
    const numericOriginal =
      original_price !== undefined && original_price !== null && Number(original_price) > numericPrice
        ? Number(original_price)
        : null;

    const created = await productRepository.create({
      id,
      storeId: store.id,
      categoryId: category_id,
      title: String(title).trim(),
      description: String(description || '').trim(),
      price: numericPrice,
      originalPrice: numericOriginal,
      fileFormat: formatUpper,
      fileSizeMb: calculatedSizeMb,
      fileKey,
      previewUrls,
      affiliateEnabled: Boolean(affiliate_enabled),
      affiliateCommissionPct: affiliate_enabled
        ? Math.min(Math.max(Math.round(Number(affiliate_commission_pct || 0)), 1), 50)
        : 0,
      storyContent:
        story_content && String(story_content).trim()
          ? String(story_content).trim()
          : null,
    });

    storeRepository
      .findFollowerUserIds(store.id)
      .then((followerIds) => {
        if (followerIds.length === 0) return;
        return Promise.all(
          followerIds
            .filter((fid) => fid !== userId)
            .map((fid) =>
              notificationRepository.create({
                userId: fid,
                title: `Produk Baru dari ${store.name}`,
                body: `${created.title} (Rp${Number(created.price).toLocaleString('id-ID')}) baru saja dirilis.`,
                type: 'PRODUCT',
              })
            )
        );
      })
      .catch(() => {});

    return {
      ...created,
      store_name: store.name,
      store_logo: store.logo_url,
    };
  },

  async updateProduct(userId, productId, body) {
    const store = await productRepository.findStoreByUserId(userId);
    if (!store) {
      throw new ServiceError(403, 'Anda belum memiliki toko', 'STORE_REQUIRED');
    }

    const nextPrice = body?.price !== undefined ? Number(body.price) : null;
    const hasOriginalPrice = body?.original_price !== undefined;
    const nextOriginalPrice = hasOriginalPrice
      ? body.original_price !== null && Number(body.original_price) > 0
        ? Number(body.original_price)
        : null
      : null;

    const updated = await productRepository.updateByIdAndStore(productId, store.id, {
      title: body?.title !== undefined ? String(body.title).trim() : null,
      description:
        body?.description !== undefined ? String(body.description).trim() : null,
      price: nextPrice,
      hasOriginalPrice,
      originalPrice:
        nextOriginalPrice !== null && nextPrice !== null && nextOriginalPrice <= nextPrice
          ? null
          : nextOriginalPrice,
      categoryId:
        body?.category_id !== undefined ? String(body.category_id) : null,
      isActive:
        body?.is_active !== undefined ? Boolean(body.is_active) : null,
      affiliateEnabled:
        body?.affiliate_enabled !== undefined
          ? Boolean(body.affiliate_enabled)
          : null,
      affiliateCommissionPct:
        body?.affiliate_commission_pct !== undefined
          ? Math.min(Math.max(Math.round(Number(body.affiliate_commission_pct || 0)), 0), 50)
          : null,
      hasStoryContent: body?.story_content !== undefined,
      storyContent:
        body?.story_content !== undefined && String(body.story_content || '').trim()
          ? String(body.story_content).trim()
          : null,
    });

    if (!updated) {
      throw new ServiceError(
        404,
        'Produk tidak ditemukan di toko Anda',
        'PRODUCT_NOT_FOUND'
      );
    }

    return {
      ...updated,
      store_name: store.name,
      store_logo: store.logo_url,
    };
  },

  async deleteProduct(userId, productId) {
    const store = await productRepository.findStoreByUserId(userId);
    if (!store) {
      throw new ServiceError(403, 'Anda belum memiliki toko', 'STORE_REQUIRED');
    }
    const orderCount = await productRepository.countOrdersForProduct(productId);
    if (orderCount > 0) {
      throw new ServiceError(
        400,
        'Produk sudah memiliki riwayat transaksi. Nonaktifkan saja agar pembeli lama tetap bisa mengunduh.',
        'PRODUCT_HAS_ORDERS'
      );
    }
    const deleted = await productRepository.deleteByIdAndStore(productId, store.id);
    if (!deleted) {
      throw new ServiceError(
        404,
        'Produk tidak ditemukan di toko Anda',
        'PRODUCT_NOT_FOUND'
      );
    }
    return deleted;
  },

  async listReviews(productId) {
    return productRepository.findReviewsByProductId(productId);
  },

  async submitReview(userId, productId, body) {
    const entitled = await productRepository.hasEntitlement(userId, productId);
    if (!entitled) {
      throw new ServiceError(
        403,
        'Hanya pembeli yang sudah membeli produk ini yang dapat memberi ulasan',
        'REVIEW_FORBIDDEN'
      );
    }

    const rating = Number(body?.rating || 0);
    if (rating < 1 || rating > 5) {
      throw new ServiceError(400, 'Rating harus antara 1 sampai 5', 'VALIDATION_ERROR');
    }

    const comment = String(body?.comment || '').trim();
    return productRepository.upsertReview({
      id: `rev_${Date.now()}`,
      productId,
      userId,
      rating: Math.round(rating),
      comment,
    });
  },
};
