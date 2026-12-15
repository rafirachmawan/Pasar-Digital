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
  file_key?: string;
  file_base64?: string;
  file_mime?: string;
  preview_base64?: string;
}

export interface PresignUploadResponse {
  upload_url: string;
  method: string;
  headers: Record<string, string>;
  file_key: string;
  expires_in: number;
}

export const productApi = {
  fetchDetail: (productId: string) =>
    apiGet<ProductDetail>(`/products/${productId}`),

  presignUpload: (payload: {
    file_format: string;
    file_size_mb: number;
    file_mime?: string;
  }) => apiPost<PresignUploadResponse>('/storage/presign-upload', payload),

  createProduct: (payload: CreateProductPayload) =>
    apiPost<ProductItem>('/products', payload),
};
