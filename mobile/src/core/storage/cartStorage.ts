import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const CART_KEY = 'digimart_cart_ids_v2';

export interface StoredCartIds {
  productIds: string[];
  selectedIds: string[];
}

export async function getStoredCartIds(): Promise<StoredCartIds> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        raw = window.localStorage.getItem(CART_KEY);
      }
    } else {
      raw = await SecureStore.getItemAsync(CART_KEY);
    }
    if (!raw) return { productIds: [], selectedIds: [] };
    const parsed = JSON.parse(raw) as Partial<StoredCartIds>;
    return {
      productIds: Array.isArray(parsed.productIds)
        ? parsed.productIds.filter((id): id is string => typeof id === 'string')
        : [],
      selectedIds: Array.isArray(parsed.selectedIds)
        ? parsed.selectedIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return { productIds: [], selectedIds: [] };
  }
}

export async function setStoredCartIds(data: StoredCartIds): Promise<void> {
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
    // Abaikan jika penyimpanan gagal
  }
}
