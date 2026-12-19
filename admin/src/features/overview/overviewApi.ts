import { apiGet } from '../../core/network/apiClient';

export interface CategoryBreakdownItem {
  category_id: string;
  category_name: string;
  product_count: number;
}

export interface TopStoreStat {
  id: string;
  name: string;
  owner_email: string;
  balance: number;
  product_count: number;
  paid_orders: number;
  revenue: number;
}

export interface RecentOrderStat {
  id: string;
  product_title: string;
  store_name: string;
  buyer_name: string;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
}

export interface AdminOverview {
  total_users: number;
  total_stores: number;
  total_store_balance: number;
  total_products: number;
  active_products: number;
  pending_withdraw_count: number;
  pending_withdraw_amount: number;
  app_balance: number;
  pending_app_fee: number;
  withdraw_fee_percent: number;
  total_paid_orders: number;
  total_gmv: number;
  active_priority_banners: number;
  category_breakdown: CategoryBreakdownItem[];
  top_stores: TopStoreStat[];
  recent_orders: RecentOrderStat[];
}

export const overviewApi = {
  fetchOverview: () => apiGet<AdminOverview>('/admin/overview'),
};
