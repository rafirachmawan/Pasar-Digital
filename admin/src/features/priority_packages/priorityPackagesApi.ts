import { apiGet, apiPost } from '../../core/network/apiClient';

export interface PriorityPackage {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  description: string;
}

export const priorityPackagesApi = {
  fetchAll: () => apiGet<PriorityPackage[]>('/admin/priority-packages'),

  update: (id: string, payload: Partial<PriorityPackage>) =>
    apiPost<PriorityPackage>(`/admin/priority-packages/${id}`, payload),
};
