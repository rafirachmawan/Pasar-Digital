import { apiGet, apiPost } from '../../../core/network/apiClient';

export interface CsMessage {
  id: string;
  user_id: string;
  store_id: string | null;
  sender_role: 'USER' | 'ADMIN' | string;
  message: string;
  image_url?: string | null;
  created_at: string;
}

export const csApi = {
  fetchMessages: () => apiGet<CsMessage[]>('/cs/messages'),
  sendMessage: (message: string, imageBase64?: string) =>
    apiPost<CsMessage>('/cs/messages', {
      message,
      image_base64: imageBase64,
    }),
};
