import { create } from 'zustand';
import { ProductItem } from '../../home/api/homeTypes';

interface CartState {
  items: ProductItem[];
  selectedIds: string[];
  addItem: (product: ProductItem) => boolean;
  removeItem: (productId: string) => void;
  removeMany: (productIds: string[]) => void;
  toggleSelect: (productId: string) => void;
  toggleSelectAll: () => void;
  clearCart: () => void;
  hasItem: (productId: string) => boolean;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  selectedIds: [],

  addItem: (product) => {
    const exists = get().items.some((item) => item.id === product.id);
    if (exists) return false;
    set((state) => ({
      items: [product, ...state.items],
      selectedIds: [product.id, ...state.selectedIds],
    }));
    return true;
  },

  removeItem: (productId) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== productId),
      selectedIds: state.selectedIds.filter((id) => id !== productId),
    })),

  removeMany: (productIds) =>
    set((state) => {
      const idSet = new Set(productIds);
      return {
        items: state.items.filter((item) => !idSet.has(item.id)),
        selectedIds: state.selectedIds.filter((id) => !idSet.has(id)),
      };
    }),

  toggleSelect: (productId) =>
    set((state) => {
      const exists = state.selectedIds.includes(productId);
      return {
        selectedIds: exists
          ? state.selectedIds.filter((id) => id !== productId)
          : [...state.selectedIds, productId],
      };
    }),

  toggleSelectAll: () =>
    set((state) => {
      const allSelected =
        state.items.length > 0 &&
        state.items.every((item) => state.selectedIds.includes(item.id));
      return {
        selectedIds: allSelected ? [] : state.items.map((item) => item.id),
      };
    }),

  clearCart: () => set({ items: [], selectedIds: [] }),

  hasItem: (productId) => get().items.some((item) => item.id === productId),
}));
