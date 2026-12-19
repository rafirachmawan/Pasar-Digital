import { apiGet, apiPost } from '../../../core/network/apiClient';

export interface AffiliateLinkItem {
  id: string;
  product_id: string;
  product_title: string;
  store_name: string;
  price: number;
  file_format: string;
  preview_urls: string[];
  code: string;
  clicks: number;
  affiliate_enabled: boolean;
  affiliate_commission_pct: number;
  sales_count: number;
  total_earned: number;
  created_at: string;
}

export interface AffiliateEarningItem {
  id: string;
  order_id: string;
  product_id: string;
  product_title: string;
  store_name: string;
  amount: number;
  commission_pct: number;
  created_at: string;
}

export interface AffiliateDashboard {
  affiliate_balance: number;
  total_links: number;
  total_sales: number;
  total_earned: number;
  links: AffiliateLinkItem[];
  earnings: AffiliateEarningItem[];
}

export const affiliateApi = {
  fetchDashboard: () => apiGet<AffiliateDashboard>('/affiliate/me'),

  getMyLink: (productId: string) =>
    apiGet<{ link: { id: string; code: string; product_id: string } | null }>(
      `/affiliate/links/${productId}`
    ),

  joinProduct: (productId: string) =>
    apiPost<{
      id: string;
      code: string;
      product_id: string;
      product_title: string;
      commission_pct: number;
      estimated_commission: number;
    }>('/affiliate/links', { product_id: productId }),

  validateCode: (code: string, productIds: string[]) =>
    apiPost<{
      code: string;
      product_id: string;
      product_title: string;
      affiliate_name: string;
      commission_pct: number;
    }>('/affiliate/validate', { code, product_ids: productIds }),
};
