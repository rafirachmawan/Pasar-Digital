import { apiGet, apiPost } from '../../core/network/apiClient';

export interface WithdrawItem {
  id: string;
  store_id: string;
  store_name: string;
  amount: number;
  fee_amount?: number;
  net_amount?: number;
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

export interface AppWithdrawItem {
  id: string;
  amount: number;
  bank_name: string;
  account_number: string;
  account_holder: string;
  notes?: string | null;
  status: string;
  gateway_provider: string;
  gateway_reference?: string | null;
  created_at: string;
  processed_at?: string | null;
}

export interface AppWalletSummary {
  available_balance: number;
  total_fees_collected: number;
  pending_fees: number;
  total_withdrawn: number;
  iris_configured: boolean;
  gateway_mode: string;
  withdraws: AppWithdrawItem[];
}

export const withdrawsApi = {
  fetchAll: () => apiGet<WithdrawItem[]>('/admin/withdraws'),

  approve: (id: string, transfer_proof: string) =>
    apiPost<WithdrawItem>(`/admin/withdraws/${id}/approve`, { transfer_proof }),

  reject: (id: string) => apiPost<WithdrawItem>(`/admin/withdraws/${id}/reject`),

  fetchAppWallet: () => apiGet<AppWalletSummary>('/admin/app-wallet'),

  withdrawAppBalance: (payload: {
    amount: number;
    bank_name: string;
    account_number: string;
    account_holder: string;
    notes?: string;
  }) =>
    apiPost<{ withdraw: AppWithdrawItem; wallet: AppWalletSummary }>(
      '/admin/app-wallet/withdraw',
      payload
    ),
};
