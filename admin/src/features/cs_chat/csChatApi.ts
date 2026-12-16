import { apiGet, apiPost } from '../../core/network/apiClient';

export interface CsThreadItem {
  user_id: string;
  user_name: string;
  user_email: string;
  user_avatar: string | null;
  store_id: string | null;
  store_name: string | null;
  store_logo: string | null;
  last_message: string;
  last_sender_role: 'USER' | 'ADMIN' | string;
  last_at: string;
  unread_count: number;
}

export interface CsMessageItem {
  id: string;
  user_id: string;
  store_id: string | null;
  sender_role: 'USER' | 'ADMIN' | string;
  message: string;
  is_read_by_admin: boolean;
  created_at: string;
}

export const csChatApi = {
  fetchThreads: () => apiGet<CsThreadItem[]>('/admin/cs/threads'),
  fetchMessages: (userId: string) =>
    apiGet<CsMessageItem[]>(`/admin/cs/threads/${userId}/messages`),
  reply: (userId: string, message: string) =>
    apiPost<CsMessageItem>(`/admin/cs/threads/${userId}/reply`, { message }),
};
