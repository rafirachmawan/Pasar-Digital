import { apiGet, apiPost } from '../../../core/network/apiClient';

export interface PriorityPackage {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  description: string;
}

export const priorityApi = {
  fetchPackages: () => apiGet<PriorityPackage[]>('/priority/packages'),

  subscribe: (payload: {
    package_id: string;
    target_product_id?: string | null;
    title: string;
    banner_base64?: string;
    pay_with_balance?: boolean;
  }) => apiPost('/priority/subscribe', payload),
};
