import { apiGet } from '../../../core/network/apiClient';
import { ProductItem } from '../../home/api/homeTypes';

export interface EntitlementItem {
  id: string;
  product_id: string;
  order_id: string;
  granted_at: string;
  product: ProductItem;
}

export interface SignedDownloadInfo {
  product_id: string;
  title: string;
  file_format: string;
  file_size_mb: number;
  signed_url: string;
  expires_at: string;
}

export const libraryApi = {
  fetchMyEntitlements: () => apiGet<EntitlementItem[]>('/entitlements'),

  requestSignedUrl: (productId: string) =>
    apiGet<SignedDownloadInfo>(`/entitlements/${productId}/download-url`),
};
