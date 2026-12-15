import { apiGet, apiPost } from '../../../core/network/apiClient';

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export const notificationApi = {
  fetchAll: () => apiGet<NotificationItem[]>('/notifications'),
  markAllRead: () =>
    apiPost<{ read_all: boolean }>('/notifications/read-all'),
};
