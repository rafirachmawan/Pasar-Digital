import { apiGet, apiPost } from '../../core/network/apiClient';

export interface WithdrawItem {
  id: string;
  store_id: string;
  store_name: string;
  amount: number;
  description: string;
  status: string;
  transfer_proof?: string | null;
  created_at: string;
  bank_info: {
    bank_name: string;
    account_number: string;
    account_holder: string;
  } | null;
}

export const withdrawsApi = {
  fetchAll: () => apiGet<WithdrawItem[]>('/admin/withdraws'),

  approve: (id: string, transfer_proof: string) =>
    apiPost<WithdrawItem>(`/admin/withdraws/${id}/approve`, { transfer_proof }),

  reject: (id: string) => apiPost<WithdrawItem>(`/admin/withdraws/${id}/reject`),
};
