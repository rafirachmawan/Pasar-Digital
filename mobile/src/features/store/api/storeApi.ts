import { apiGet, apiPost } from '../../../core/network/apiClient';
import {
  OpenStorePayload,
  SellerDashboardData,
  StoreModel,
  StoreProfileData,
} from './storeTypes';

export const storeApi = {
  fetchMyDashboard: () => apiGet<SellerDashboardData>('/stores/me/dashboard'),

  fetchStoreProfile: (storeId: string) =>
    apiGet<StoreProfileData>(`/stores/${storeId}`),

  openStore: (payload: OpenStorePayload) =>
    apiPost<StoreModel>('/stores', payload),

  updateMyStore: (payload: Partial<OpenStorePayload>) =>
    apiPost<StoreModel>('/stores/me/update', payload),

  toggleFollow: (storeId: string) =>
    apiPost<{
      following: boolean;
      follower_count: number;
      is_following: boolean;
    }>(`/stores/${storeId}/follow`),
};
