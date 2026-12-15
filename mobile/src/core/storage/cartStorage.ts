import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { ProductItem } from '../../features/home/api/homeTypes';

const CART_KEY = 'digimart_cart_state_v1';

export interface StoredCartData {
  items: ProductItem[];
  selectedIds: string[];
}

export async function getStoredCart(): Promise<StoredCartData> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(CART_KEY);
      }
    } else {
      raw = await SecureStore.getItemAsync(CART_KEY);
    }
    if (!raw) return { items: [], selectedIds: [] };
    const parsed = JSON.parse(raw) as Partial<StoredCartData>;
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      selectedIds: Array.isArray(parsed.selectedIds) ? parsed.selectedIds : [],
    };
  } catch {
    return { items: [], selectedIds: [] };
  }
}

export async function setStoredCart(data: StoredCartData): Promise<void> {
  try {
    const raw = JSON.stringify(data);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CART_KEY, raw);
      }
      return;
    }
    await SecureStore.setItemAsync(CART_KEY, raw);
  } catch {
    // Abaikan jika penyimpanan melebihi batas atau gagal
  }
}
