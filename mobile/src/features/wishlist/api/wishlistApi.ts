import { apiGet, apiPost } from '../../../core/network/apiClient';
import { ProductItem } from '../../home/api/homeTypes';

export const wishlistApi = {
  fetchWishlist: () => apiGet<ProductItem[]>('/wishlist'),

  toggleWishlist: (productId: string) =>
    apiPost<{ product_id: string; wishlisted: boolean }>(
      `/wishlist/${productId}/toggle`
    ),
};
