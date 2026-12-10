import { apiGet } from '../../../core/network/apiClient';
import { HomeFeed } from './homeTypes';

export const homeApi = {
  fetchHome: (params?: { q?: string; category?: string }) =>
    apiGet<HomeFeed>('/home', params),
};
