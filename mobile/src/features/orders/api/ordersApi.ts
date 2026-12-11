import { apiGet } from '../../../core/network/apiClient';

export interface BuyerOrderItem {
  id: string;
  product_id: string;
  store_id: string;
  store_name: string;
  product_title: string;
  file_format: string;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
}

export const ordersApi = {
  fetchMyOrders: () => apiGet<BuyerOrderItem[]>('/orders'),
};
