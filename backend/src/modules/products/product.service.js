import { query as dbQuery } from '../../core/db.js';
import {
  getSignedDownloadUrl,
  getSignedUploadUrl,
  refreshPublicImageUrl,
  refreshPublicImageUrls,
  uploadObject,
} from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { storeRepository } from '../stores/store.repository.js';
import {
  extractTextPagesFromImages,
  extractTextPagesFromPdf,
} from './pdf_extractor.js';
import { productRepository } from './product.repository.js';

export const productService = {
  async list(storeId) {
    const rows = await productRepository.findAll(storeId);
    return Promise.all(
      rows.map(async (r) => ({
        ...r,
        store_logo: await refreshPublicImageUrl(r.store_logo),
        preview_urls: await refreshPublicImageUrls(r.preview_urls),
      }))
    );
  },

  async getDetail(productId) {
    const row = await productRepository.findById(productId);
    if (!row) {
      throw new ServiceError(404, 'Produk tidak ditemukan', 'PRODUCT_NOT_FOUND');
    }
    const [freshStoreLogo, freshPreviewUrls, flashRes] = await Promise.all([
      refreshPublicImageUrl(row.store_logo),
      refreshPublicImageUrls(row.preview_urls),
      dbQuery(
        `SELECT id, original_price, flash_price, quota, sold_count, end_at
         FROM flash_sales
         WHERE product_id = $1
           AND status = 'APPROVED'
           AND end_at > NOW()
           AND sold_count < quota
         ORDER BY end_at ASC
         LIMIT 1`,
        [row.id]
      ),
    ]);
    const activeFlash = flashRes.rows[0] || null;
    const effectivePrice = activeFlash
      ? Number(activeFlash.flash_price)
      : Number(row.price);
    const effectiveOriginal = activeFlash
      ? Number(activeFlash.original_price)
      : row.original_price
      ? Number(row.original_price)
      : null;
    return {
      id: row.id,
      store_id: row.store_id,
      store_name: row.store_name,
      store_logo: freshStoreLogo,
      category_id: row.category_id,
      category_name: row.category_name || row.category_id,
      title: row.title,
      description: row.description,
      price: effectivePrice,
      original_price: effectiveOriginal,
      flash_sale: activeFlash
        ? {
            id: activeFlash.id,
            original_price: Number(activeFlash.original_price),
            flash_price: Number(activeFlash.flash_price),
            quota: Number(activeFlash.quota),
            sold_count: Number(activeFlash.sold_count),
            end_at: activeFlash.end_at,
          }
        : null,
      file_format: row.file_format,
      file_size_mb: row.file_size_mb,
      file_key: row.file_key,
      preview_urls: freshPreviewUrls,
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
        logo_url: freshStoreLogo,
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

    let finalStoryContent =
      story_content && String(story_content).trim()
        ? String(story_content).trim()
        : null;

    const isStorybookCategory =
      String(category_id || '').toLowerCase() === 'storybook' ||
      formatUpper === 'STORYBOOK';

    if (!finalStoryContent && isStorybookCategory && (formatUpper === 'PDF' || formatUpper === 'STORYBOOK')) {
      try {
        let pdfBuf = null;
        if (!providedFileKey && file_base64) {
          pdfBuf = Buffer.from(String(file_base64), 'base64');
        } else if (fileKey) {
          const dlUrl = await getSignedDownloadUrl(fileKey, 120);
          const dlRes = await fetch(dlUrl);
          if (dlRes.ok) {
            pdfBuf = Buffer.from(await dlRes.arrayBuffer());
          }
        }
        if (pdfBuf && pdfBuf.length > 4 && pdfBuf.subarray(0, 4).toString('latin1') === '%PDF') {
          const pages = await extractTextPagesFromPdf(pdfBuf);
          if (pages.length > 0) {
            finalStoryContent = pages.join('\n---\n');
          }
        }
      } catch {
        // Biarkan kosong jika bukan PDF teks atau gagal diekstrak
      }
    }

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
      storyContent: finalStoryContent,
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

    let nextFileKey = null;
    let nextFileSizeMb = null;
    let nextFileFormat =
      body?.file_format !== undefined ? String(body.file_format).toUpperCase() : null;

    if (body?.file_key) {
      const normalizedKey = String(body.file_key);
      if (!normalizedKey.startsWith(`stores/${store.id}/`)) {
        throw new ServiceError(
          403,
          'Kunci file tidak valid untuk toko Anda',
          'INVALID_FILE_KEY'
        );
      }
      nextFileKey = normalizedKey;
      nextFileSizeMb =
        body?.file_size_mb !== undefined ? Number(body.file_size_mb) : null;
      if (nextFileSizeMb !== null && nextFileSizeMb > 50) {
        throw new ServiceError(
          400,
          'Ukuran file maksimal adalah 50MB',
          'FILE_TOO_LARGE'
        );
      }
    }

    const hasPreviewUpdate =
      Array.isArray(body?.preview_urls) ||
      (Array.isArray(body?.new_preview_base64_list) &&
        body.new_preview_base64_list.length > 0);
    let nextPreviewUrls = null;

    if (hasPreviewUpdate) {
      const keptUrls = Array.isArray(body?.preview_urls)
        ? body.preview_urls.filter((u) => typeof u === 'string' && u.trim().length > 0)
        : [];
      const newB64List = Array.isArray(body?.new_preview_base64_list)
        ? body.new_preview_base64_list
            .filter((item) => typeof item === 'string' && item.length > 0)
            .slice(0, Math.max(0, 5 - keptUrls.length))
        : [];
      const uploadedUrls = await Promise.all(
        newB64List.map(async (b64, idx) => {
          const previewKey = `stores/${store.id}/previews/${productId}_upd_${Date.now()}_${idx}.jpg`;
          await uploadObject(
            previewKey,
            Buffer.from(b64, 'base64'),
            'image/jpeg'
          );
          return getSignedDownloadUrl(previewKey, 604800);
        })
      );
      nextPreviewUrls = [...keptUrls, ...uploadedUrls].slice(0, 5);
    }

    let hasStoryContent = body?.story_content !== undefined;
    let nextStoryContent =
      hasStoryContent && String(body.story_content || '').trim()
        ? String(body.story_content).trim()
        : null;

    const nextCatLower = String(
      body?.category_id !== undefined ? body.category_id : existing.category_id
    ).toLowerCase();
    const isStorybookUpdate =
      nextCatLower === 'storybook' || nextFileFormat === 'STORYBOOK';

    if (
      nextFileKey &&
      !nextStoryContent &&
      isStorybookUpdate &&
      (nextFileFormat === 'PDF' || nextFileFormat === 'STORYBOOK')
    ) {
      try {
        const dlUrl = await getSignedDownloadUrl(nextFileKey, 120);
        const dlRes = await fetch(dlUrl);
        if (dlRes.ok) {
          const pdfBuf = Buffer.from(await dlRes.arrayBuffer());
          if (pdfBuf.length > 4 && pdfBuf.subarray(0, 4).toString('latin1') === '%PDF') {
            const pages = await extractTextPagesFromPdf(pdfBuf);
            if (pages.length > 0) {
              hasStoryContent = true;
              nextStoryContent = pages.join('\n---\n');
            }
          }
        }
      } catch {
        // biarkan story_content sebelumnya jika gagal ekstrak
      }
    }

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
      hasStoryContent,
      storyContent: nextStoryContent,
      fileKey: nextFileKey,
      fileSizeMb: nextFileSizeMb,
      fileFormat: nextFileFormat,
      hasPreviewUrls: hasPreviewUpdate,
      previewUrls: nextPreviewUrls,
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
    const rows = await productRepository.findReviewsByProductId(productId);
    return Promise.all(
      rows.map(async (r) => ({
        ...r,
        user_avatar: await refreshPublicImageUrl(r.user_avatar),
        photo_urls: await refreshPublicImageUrls(
          Array.isArray(r.photo_urls) ? r.photo_urls : []
        ),
      }))
    );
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

    const rawPhotos = Array.isArray(body?.photo_base64_list)
      ? body.photo_base64_list.slice(0, 3)
      : [];
    const photoUrls = [];
    for (let i = 0; i < rawPhotos.length; i += 1) {
      const cleanB64 = String(rawPhotos[i] || '')
        .replace(/^data:image\/\w+;base64,/, '')
        .trim();
      if (!cleanB64) continue;
      const key = `reviews/${productId}_${userId}_${Date.now()}_${i}.jpg`;
      await uploadObject(key, Buffer.from(cleanB64, 'base64'), 'image/jpeg');
      photoUrls.push(await getSignedDownloadUrl(key, 604800));
    }

    const comment = String(body?.comment || '').trim();
    return productRepository.upsertReview({
      id: `rev_${Date.now()}`,
      productId,
      userId,
      rating: Math.round(rating),
      comment,
      photoUrls,
    });
  },

  async replyReview(userId, productId, reviewId, replyText) {
    const cleanReply = String(replyText || '').trim();
    if (!cleanReply) {
      throw new ServiceError(400, 'Balasan ulasan tidak boleh kosong', 'VALIDATION_ERROR');
    }
    const review = await productRepository.findReviewById(reviewId);
    if (!review || review.product_id !== productId) {
      throw new ServiceError(404, 'Ulasan tidak ditemukan', 'REVIEW_NOT_FOUND');
    }
    if (review.seller_user_id !== userId) {
      throw new ServiceError(
        403,
        'Hanya pemilik toko yang dapat membalas ulasan ini',
        'FORBIDDEN'
      );
    }

    const updated = await productRepository.replyToReview(reviewId, cleanReply);

    await notificationRepository
      .create({
        userId: review.user_id,
        title: `Balasan ulasan dari ${review.store_name}`,
        body: `Pada "${review.product_title}": ${cleanReply.slice(0, 100)}`,
        type: 'REVIEW_REPLY',
      })
      .catch(() => {});

    return updated;
  },

  async extractStoryContent(userId, body) {
    const store = await productRepository.findStoreByUserId(userId);
    if (!store) {
      throw new ServiceError(
        403,
        'Anda harus membuka toko terlebih dahulu',
        'STORE_REQUIRED'
      );
    }

    const mode = body?.mode === 'ocr' ? 'ocr' : 'pdf';
    if (mode === 'ocr') {
      const images = Array.isArray(body?.image_base64_list)
        ? body.image_base64_list
        : [];
      if (images.length === 0) {
        throw new ServiceError(
          400,
          'Pilih minimal 1 gambar halaman cerita terlebih dahulu',
          'VALIDATION_ERROR'
        );
      }
      const pages = await extractTextPagesFromImages(images);
      return {
        mode: 'image_ocr',
        page_count: pages.length,
        story_content: pages.join('\n---\n'),
        message:
          pages.length > 0
            ? `Berhasil memindai teks dari ${pages.length} gambar halaman.`
            : 'Teks tidak terdeteksi di gambar. Pastikan gambar jelas atau ketik manual.',
      };
    }

    let pdfBuffer = null;
    if (body?.file_base64) {
      const cleanB64 = String(body.file_base64)
        .replace(/^data:application\/pdf;base64,/, '')
        .trim();
      pdfBuffer = Buffer.from(cleanB64, 'base64');
    } else if (body?.file_key) {
      const key = String(body.file_key);
      if (!key.startsWith(`stores/${store.id}/`)) {
        throw new ServiceError(403, 'Kunci file tidak valid', 'INVALID_FILE_KEY');
      }
      const url = await getSignedDownloadUrl(key, 120);
      const res = await fetch(url);
      if (!res.ok) {
        throw new ServiceError(502, 'Gagal mengunduh file PDF untuk diekstrak', 'PDF_FETCH_ERROR');
      }
      pdfBuffer = Buffer.from(await res.arrayBuffer());
    }

    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new ServiceError(
        400,
        'Pilih file PDF terlebih dahulu untuk mengekstrak teks',
        'VALIDATION_ERROR'
      );
    }

    const pages = await extractTextPagesFromPdf(pdfBuffer);
    return {
      mode: 'pdf_text',
      page_count: pages.length,
      story_content: pages.join('\n---\n'),
      message:
        pages.length > 0
          ? `Berhasil mengekstrak ${pages.length} halaman teks dari PDF.`
          : 'PDF ini tidak memiliki lapisan teks (kemungkinan bergambar). Gunakan tombol Scan Teks dari Gambar (OCR).',
    };
  },
};
