import { apiGet } from '../../../core/network/apiClient';
import { HomeFeed } from './homeTypes';

export type HomeSortOption = 'newest' | 'price_asc' | 'price_desc';

export const homeApi = {
  fetchHome: (params?: {
    q?: string;
    category?: string;
    sort?: HomeSortOption;
  }) => apiGet<HomeFeed>('/home', params),
};
