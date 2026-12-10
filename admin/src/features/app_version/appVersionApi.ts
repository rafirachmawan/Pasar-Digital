import { apiGet, apiPost } from '../../core/network/apiClient';

export interface AppVersionConfig {
  id: string;
  version_code: number;
  latest_version: string;
  apk_url: string;
  is_force_update: boolean;
  changelog: string;
}

export const appVersionApi = {
  fetch: () => apiGet<AppVersionConfig>('/admin/app-version'),

  update: (payload: Partial<AppVersionConfig>) =>
    apiPost<AppVersionConfig>('/admin/app-version', payload),
};
