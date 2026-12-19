import { apiGet, apiPost } from '../../../core/network/apiClient';
import { BankInfo } from '../../store/api/storeTypes';

export interface WalletTransaction {
  id: string;
  store_id: string;
  type: 'CREDIT' | 'WITHDRAW' | string;
  amount: number;
  fee_amount?: number;
  net_amount?: number;
  description: string;
  status: string;
  created_at: string;
}

export interface WalletSummary {
  balance: number;
  bank_info: BankInfo;
  min_withdraw: number;
  withdraw_fee_percent?: number;
  transactions: WalletTransaction[];
}

export const walletApi = {
  fetchWallet: () => apiGet<WalletSummary>('/wallet'),

  requestWithdraw: (amount: number) =>
    apiPost<{ balance: number; transaction: WalletTransaction }>(
      '/wallet/withdraw',
      { amount }
    ),
};
