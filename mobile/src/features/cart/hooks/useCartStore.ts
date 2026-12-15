import { create } from 'zustand';
import {
  getStoredCartIds,
  setStoredCartIds,
} from '../../../core/storage/cartStorage';
import { homeApi } from '../../home/api/homeApi';
import { ProductItem } from '../../home/api/homeTypes';

interface CartState {
  items: ProductItem[];
  selectedIds: string[];
  hydrateCart: () => Promise<void>;
  addItem: (product: ProductItem) => boolean;
  removeItem: (productId: string) => void;
  removeMany: (productIds: string[]) => void;
  toggleSelect: (productId: string) => void;
  toggleSelectAll: () => void;
  clearCart: () => void;
  hasItem: (productId: string) => boolean;
}

function persistCart(items: ProductItem[], selectedIds: string[]) {
  void setStoredCartIds({
    productIds: items.map((i) => i.id),
    selectedIds,
  });
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  selectedIds: [],

  hydrateCart: async () => {
    const saved = await getStoredCartIds();
    if (saved.productIds.length === 0) return;
    try {
      const feed = await homeApi.fetchHome({ category: 'all' });
      const byId = new Map(feed.products.map((p) => [p.id, p]));
      const items = saved.productIds
        .map((id) => byId.get(id))
        .filter((item): item is ProductItem => Boolean(item));
      const validIds = new Set(items.map((i) => i.id));
      const selectedIds = saved.selectedIds.filter((id) => validIds.has(id));
      set({ items, selectedIds });
    } catch {
      // Abaikan jika backend belum dapat dihubungi saat startup
    }
  },

  addItem: (product) => {
    const exists = get().items.some((item) => item.id === product.id);
    if (exists) return false;
    set((state) => {
      const items = [product, ...state.items];
      const selectedIds = [product.id, ...state.selectedIds];
      persistCart(items, selectedIds);
      return { items, selectedIds };
    });
    return true;
  },

  removeItem: (productId) =>
    set((state) => {
      const items = state.items.filter((item) => item.id !== productId);
      const selectedIds = state.selectedIds.filter((id) => id !== productId);
      persistCart(items, selectedIds);
      return { items, selectedIds };
    }),

  removeMany: (productIds) =>
    set((state) => {
      const idSet = new Set(productIds);
      const items = state.items.filter((item) => !idSet.has(item.id));
      const selectedIds = state.selectedIds.filter((id) => !idSet.has(id));
      persistCart(items, selectedIds);
      return { items, selectedIds };
    }),

  toggleSelect: (productId) =>
    set((state) => {
      const exists = state.selectedIds.includes(productId);
      const selectedIds = exists
        ? state.selectedIds.filter((id) => id !== productId)
        : [...state.selectedIds, productId];
      persistCart(state.items, selectedIds);
      return { selectedIds };
    }),

  toggleSelectAll: () =>
    set((state) => {
      const allSelected =
        state.items.length > 0 &&
        state.items.every((item) => state.selectedIds.includes(item.id));
      const selectedIds = allSelected ? [] : state.items.map((item) => item.id);
      persistCart(state.items, selectedIds);
      return { selectedIds };
    }),

  clearCart: () => {
    persistCart([], []);
    set({ items: [], selectedIds: [] });
  },

  hasItem: (productId) => get().items.some((item) => item.id === productId),
}));
