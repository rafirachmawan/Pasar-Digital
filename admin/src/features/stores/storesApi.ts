import { apiGet, apiPost } from '../../core/network/apiClient';

export interface StoreProductItem {
  id: string;
  store_id: string;
  category_id: string;
  title: string;
  description: string;
  price: number;
  file_format: string;
  file_size_mb: number;
  is_active: boolean;
  created_at: string;
}

export interface AdminStoreItem {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  description: string;
  logo_url: string | null;
  bank_info: {
    bank_name?: string;
    account_number?: string;
    account_holder?: string;
  } | null;
  balance: number;
  owner_name: string;
  owner_email: string;
  active_promos: number;
  total_products: number;
  products: StoreProductItem[];
}

export const storesApi = {
  fetchStores: () => apiGet<AdminStoreItem[]>('/admin/stores'),

  createStoreProduct: (
    storeId: string,
    payload: {
      title: string;
      description: string;
      price: number;
      category_id: string;
      file_format: string;
    }
  ) => apiPost<StoreProductItem>(`/admin/stores/${storeId}/products`, payload),

  toggleProduct: (productId: string) =>
    apiPost<{ id: string; is_active: boolean }>(
      `/admin/products/${productId}/toggle`
    ),

  resetPassword: (storeId: string, password: string) =>
    apiPost<{ store_id: string; store_name: string; email: string | null }>(
      `/admin/stores/${storeId}/reset-password`,
      { password }
    ),
};
