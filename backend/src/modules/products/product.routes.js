import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { productService } from './product.service.js';

export function registerProductRoutes(router) {
  router.get('/api/products', async ({ query, res }) => {
    const items = await productService.list(query.store_id);
    sendSuccess(res, 200, 'Daftar produk berhasil diambil', items);
  });

  router.get('/api/products/:id', async ({ params, res }) => {
    try {
      const detail = await productService.getDetail(params.id);
      sendSuccess(res, 200, 'Detail produk berhasil diambil', detail);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.post('/api/storage/presign-upload', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const signed = await productService.createPresignedUpload(user.id, body);
      sendSuccess(res, 200, 'URL unggah sementara berhasil dibuat', signed);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.post('/api/products/extract-story', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const extracted = await productService.extractStoryContent(user.id, body);
      sendSuccess(res, 200, extracted.message, extracted);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.post('/api/products', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const created = await productService.createProduct(user.id, body);
      sendSuccess(res, 201, 'Produk digital berhasil diunggah', created);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.post('/api/products/:id/update', async ({ req, params, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const updated = await productService.updateProduct(user.id, params.id, body);
      sendSuccess(res, 200, 'Produk berhasil diperbarui', updated);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.post('/api/products/:id/delete', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const deleted = await productService.deleteProduct(user.id, params.id);
      sendSuccess(res, 200, 'Produk berhasil dihapus permanen', deleted);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.get('/api/products/:id/reviews', async ({ params, res }) => {
    const reviews = await productService.listReviews(params.id);
    sendSuccess(res, 200, 'Ulasan produk berhasil diambil', reviews);
  });

  router.post('/api/products/:id/reviews', async ({ req, params, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const review = await productService.submitReview(user.id, params.id, body);
      sendSuccess(res, 201, 'Ulasan Anda berhasil disimpan', review);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });

  router.post('/api/products/:id/reviews/:reviewId/reply', async ({ req, params, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const updated = await productService.replyReview(
        user.id,
        params.id,
        params.reviewId,
        body?.reply
      );
      sendSuccess(res, 200, 'Balasan ulasan berhasil dikirim', updated);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });
}
