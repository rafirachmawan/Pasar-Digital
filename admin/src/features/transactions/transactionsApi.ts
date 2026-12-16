import { apiGet } from '../../core/network/apiClient';

export interface AdminTransactionItem {
  id: string;
  checkout_group_id: string | null;
  amount: number;
  gateway_fee: number;
  platform_fee: number;
  payment_method: string;
  bank_code: string | null;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED' | string;
  created_at: string;
  paid_at: string | null;
  product_id: string;
  product_title: string;
  file_format: string;
  store_id: string;
  store_name: string;
  buyer_id: string;
  buyer_name: string;
  buyer_email: string;
}

export const transactionsApi = {
  fetchAll: (status = 'ALL') =>
    apiGet<AdminTransactionItem[]>(
      `/admin/transactions${status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : ''}`
    ),
};
