import { apiGet, apiPost } from '../../../core/network/apiClient';
import { ProductItem } from '../../home/api/homeTypes';

export interface ProductDetail extends ProductItem {
  category_name?: string;
  store?: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
  } | null;
}

export interface CreateProductPayload {
  title: string;
  description: string;
  price: number;
  category_id: string;
  file_format: string;
  file_size_mb?: number;
  file_base64?: string;
  file_mime?: string;
  preview_base64?: string;
}

export const productApi = {
  fetchDetail: (productId: string) =>
    apiGet<ProductDetail>(`/products/${productId}`),

  createProduct: (payload: CreateProductPayload) =>
    apiPost<ProductItem>('/products', payload),
};
