import { requireAuth } from '../../core/auth_middleware.js';
import { sendSuccess } from '../../core/response.js';
import { wishlistService } from './wishlist.service.js';

export function registerWishlistRoutes(router) {
  router.get('/api/wishlist', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const items = await wishlistService.list(user.id);
    sendSuccess(res, 200, 'Daftar wishlist berhasil diambil', items);
  });

  router.post('/api/wishlist/:productId/toggle', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const result = await wishlistService.toggle(user.id, params.productId);
    sendSuccess(
      res,
      200,
      result.wishlisted ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit',
      result
    );
  });
}
