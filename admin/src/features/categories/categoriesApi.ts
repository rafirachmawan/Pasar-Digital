import { apiDelete, apiGet, apiPost } from '../../core/network/apiClient';

export interface CategoryItem {
  id: string;
  name: string;
}

export const categoriesApi = {
  fetchAll: () => apiGet<CategoryItem[]>('/admin/categories'),

  create: (name: string) => apiPost<CategoryItem>('/admin/categories', { name }),

  remove: (id: string) => apiDelete<CategoryItem>(`/admin/categories/${id}`),
};
