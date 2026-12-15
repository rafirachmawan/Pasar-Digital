import { apiGet, apiPost } from '../../core/network/apiClient';

export interface PriorityPackage {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  description: string;
}

export interface PrioritySubscription {
  id: string;
  store_id: string;
  store_name: string;
  title: string;
  banner_url: string;
  target_product_id: string | null;
  target_product_title: string | null;
  start_date: string;
  end_date: string;
  status: string;
}

export const priorityPackagesApi = {
  fetchAll: () => apiGet<PriorityPackage[]>('/admin/priority-packages'),

  update: (id: string, payload: Partial<PriorityPackage>) =>
    apiPost<PriorityPackage>(`/admin/priority-packages/${id}`, payload),

  fetchSubscriptions: () =>
    apiGet<PrioritySubscription[]>('/admin/priority-subscriptions'),

  toggleSubscription: (id: string) =>
    apiPost<PrioritySubscription>(`/admin/priority-subscriptions/${id}/toggle`),

  createSubscription: (payload: {
    store_id: string;
    target_product_id?: string | null;
    title: string;
    duration_days: number;
  }) => apiPost<PrioritySubscription>('/admin/priority-subscriptions', payload),
};
