import { wishlistRepository } from './wishlist.repository.js';

export const wishlistService = {
  async list(userId) {
    return wishlistRepository.findByUserId(userId);
  },

  async toggle(userId, productId) {
    const exists = await wishlistRepository.exists(userId, productId);
    if (exists) {
      await wishlistRepository.remove(userId, productId);
      return { product_id: productId, wishlisted: false };
    }
    await wishlistRepository.add(`wish_${Date.now()}`, userId, productId);
    return { product_id: productId, wishlisted: true };
  },
};
