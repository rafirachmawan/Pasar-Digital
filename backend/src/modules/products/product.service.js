import { uploadObject } from '../../core/storage.js';
import { ServiceError } from '../auth/auth.service.js';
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
      file_format: row.file_format,
      file_size_mb: row.file_size_mb,
      file_key: row.file_key,
      preview_urls: row.preview_urls,
      is_active: row.is_active,
      created_at: row.created_at,
      store: {
        id: row.store_id,
        name: row.store_name,
        slug: row.store_slug,
        logo_url: row.store_logo,
      },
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
      category_id,
      file_format,
      file_size_mb,
      file_base64,
      file_mime,
      preview_base64,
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
    const fileKey = `stores/${store.id}/${id}.${formatUpper.toLowerCase()}`;

    const fileBytes = file_base64
      ? Buffer.from(String(file_base64), 'base64')
      : Buffer.from(
          `Digimart Product Asset\nTitle: ${String(title).trim()}\nFormat: ${formatUpper}\n`,
          'utf8'
        );

    const calculatedSizeMb = file_base64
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

    const previewUrls = preview_base64
      ? [`data:image/jpeg;base64,${preview_base64}`]
      : [`https://picsum.photos/seed/${id}/800/600`];

    const created = await productRepository.create({
      id,
      storeId: store.id,
      categoryId: category_id,
      title: String(title).trim(),
      description: String(description || '').trim(),
      price: Number(price),
      fileFormat: formatUpper,
      fileSizeMb: calculatedSizeMb,
      fileKey,
      previewUrls,
    });

    return {
      ...created,
      store_name: store.name,
      store_logo: store.logo_url,
    };
  },
};
