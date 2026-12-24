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
  original_price?: number | null;
  category_id: string;
  file_format: string;
  file_size_mb?: number;
  file_key?: string;
  file_base64?: string;
  file_mime?: string;
  preview_base64?: string;
  preview_base64_list?: string[];
  affiliate_enabled?: boolean;
  affiliate_commission_pct?: number;
  story_content?: string | null;
}

export interface PresignUploadResponse {
  upload_url: string;
  method: string;
  headers: Record<string, string>;
  file_key: string;
  expires_in: number;
}

export interface ProductReview {
  id: string;
  product_id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  rating: number;
  comment: string;
  photo_urls?: string[];
  seller_reply?: string | null;
  seller_replied_at?: string | null;
  created_at: string;
}

export interface UpdateProductPayload {
  title?: string;
  description?: string;
  price?: number;
  original_price?: number | null;
  category_id?: string;
  is_active?: boolean;
  affiliate_enabled?: boolean;
  affiliate_commission_pct?: number;
  story_content?: string | null;
  file_key?: string;
  file_size_mb?: number;
  file_format?: string;
  preview_urls?: string[];
  new_preview_base64_list?: string[];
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

  extractStory: (payload: {
    mode: 'pdf' | 'ocr';
    file_base64?: string;
    file_key?: string;
    image_base64_list?: string[];
  }) =>
    apiPost<{
      mode: string;
      page_count: number;
      story_content: string;
      message: string;
    }>('/products/extract-story', payload),

  updateProduct: (productId: string, payload: UpdateProductPayload) =>
    apiPost<ProductItem>(`/products/${productId}/update`, payload),

  deleteProduct: (productId: string) =>
    apiPost<{ id: string }>(`/products/${productId}/delete`),

  fetchReviews: (productId: string) =>
    apiGet<ProductReview[]>(`/products/${productId}/reviews`),

  submitReview: (
    productId: string,
    payload: { rating: number; comment: string; photo_base64_list?: string[] }
  ) => apiPost<ProductReview>(`/products/${productId}/reviews`, payload),

  replyReview: (productId: string, reviewId: string, reply: string) =>
    apiPost<ProductReview>(`/products/${productId}/reviews/${reviewId}/reply`, {
      reply,
    }),
};
