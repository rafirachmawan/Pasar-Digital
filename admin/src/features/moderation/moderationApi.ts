import { apiGet, apiPost } from '../../core/network/apiClient';

export interface AdminProduct {
  id: string;
  store_id: string;
  store_name: string;
  category_id: string;
  title: string;
  price: number;
  file_format: string;
  is_active: boolean;
}

export const moderationApi = {
  fetchProducts: () => apiGet<AdminProduct[]>('/admin/products'),

  toggleProduct: (id: string) =>
    apiPost<AdminProduct>(`/admin/products/${id}/toggle`),
};
