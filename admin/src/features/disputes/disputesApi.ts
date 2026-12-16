import { apiGet, apiPost } from '../../core/network/apiClient';

export interface AdminDisputeItem {
  id: string;
  order_id: string;
  buyer_id: string;
  store_id: string;
  reason: string;
  description: string;
  status: 'OPEN' | 'REFUNDED' | 'REJECTED' | string;
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
  amount: number;
  payment_method: string;
  checkout_group_id: string | null;
  product_title: string;
  store_name: string;
  buyer_name: string;
  buyer_email: string;
}

export const disputesApi = {
  fetchAll: () => apiGet<AdminDisputeItem[]>('/admin/disputes'),
  resolve: (id: string, action: 'REFUND' | 'REJECT', adminNote?: string) =>
    apiPost(`/admin/disputes/${id}/resolve`, {
      action,
      admin_note: adminNote || '',
    }),
};
