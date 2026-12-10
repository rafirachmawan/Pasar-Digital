import { apiGet } from '../../core/network/apiClient';

export interface AdminOverview {
  total_users: number;
  total_stores: number;
  total_products: number;
  active_products: number;
  pending_withdraw_count: number;
  pending_withdraw_amount: number;
  total_paid_orders: number;
  total_gmv: number;
}

export const overviewApi = {
  fetchOverview: () => apiGet<AdminOverview>('/admin/overview'),
};
