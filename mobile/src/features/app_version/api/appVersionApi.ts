import { apiGet } from '../../../core/network/apiClient';

export interface AppVersionInfo {
  id: string;
  version_code: number;
  latest_version: string;
  apk_url: string;
  is_force_update: boolean;
  changelog: string;
}

export const appVersionApi = {
  checkVersion: () => apiGet<AppVersionInfo>('/app-version'),
};
