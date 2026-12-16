import { apiGet, apiPost } from '../../../core/network/apiClient';

export interface CsMessage {
  id: string;
  user_id: string;
  store_id: string | null;
  sender_role: 'USER' | 'ADMIN' | string;
  message: string;
  created_at: string;
}

export const csApi = {
  fetchMessages: () => apiGet<CsMessage[]>('/cs/messages'),
  sendMessage: (message: string) =>
    apiPost<CsMessage>('/cs/messages', { message }),
};
