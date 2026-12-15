import { create } from 'zustand';
import { ProductItem } from '../../home/api/homeTypes';
import { wishlistApi } from '../api/wishlistApi';

interface WishlistState {
  items: ProductItem[];
  isLoading: boolean;
  loadWishlist: () => Promise<void>;
  toggleItem: (product: ProductItem) => Promise<boolean>;
  isWishlisted: (productId: string) => boolean;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  items: [],
  isLoading: false,

  loadWishlist: async () => {
    set({ isLoading: true });
    try {
      const items = await wishlistApi.fetchWishlist();
      set({ items, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  toggleItem: async (product) => {
    const res = await wishlistApi.toggleWishlist(product.id);
    set((state) => {
      if (res.wishlisted) {
        const exists = state.items.some((i) => i.id === product.id);
        return {
          items: exists ? state.items : [product, ...state.items],
        };
      }
      return {
        items: state.items.filter((i) => i.id !== product.id),
      };
    });
    return res.wishlisted;
  },

  isWishlisted: (productId) => get().items.some((i) => i.id === productId),

  clearWishlist: () => set({ items: [] }),
}));
