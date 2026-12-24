import { apiGet, apiPost } from '../../../core/network/apiClient';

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
  paid_at?: string | null;
  preview_urls?: string[];
  created_at: string;
}

export interface OrderDisputeItem {
  id: string;
  order_id: string;
  reason: string;
  description: string;
  status: 'OPEN' | 'REFUNDED' | 'REJECTED' | string;
  admin_note: string | null;
  created_at: string;
}

export const ordersApi = {
  fetchMyOrders: () => apiGet<BuyerOrderItem[]>('/orders'),
  fetchMyDisputes: () => apiGet<OrderDisputeItem[]>('/disputes/me'),
  submitDispute: (
    orderId: string,
    payload: { reason: string; description: string }
  ) => apiPost<OrderDisputeItem>(`/orders/${orderId}/dispute`, payload),
};
