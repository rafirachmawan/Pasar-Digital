import { apiGet, apiPost } from '../../../core/network/apiClient';

export interface ChatThreadSummary {
  store_id: string;
  store_name: string;
  store_logo: string | null;
  store_owner_id: string;
  buyer_id: string;
  buyer_name: string;
  buyer_avatar: string | null;
  sender_role: 'BUYER' | 'SELLER';
  last_message: string;
  last_at: string;
}

export interface ChatMessageItem {
  id: string;
  store_id: string;
  buyer_id: string;
  sender_role: 'BUYER' | 'SELLER';
  message: string;
  image_url?: string | null;
  created_at: string;
}

export interface ChatThreadResponse {
  store: {
    id: string;
    user_id: string;
    name: string;
    logo_url: string | null;
  };
  buyer_id: string;
  messages: ChatMessageItem[];
}

export const chatApi = {
  fetchThreads: () => apiGet<ChatThreadSummary[]>('/chats'),

  fetchMessages: (storeId: string, buyerId: string) =>
    apiGet<ChatThreadResponse>(`/chats/${storeId}/${buyerId}`),

  sendMessage: (
    storeId: string,
    payload: { message: string; buyer_id?: string; image_base64?: string }
  ) => apiPost<ChatMessageItem>(`/chats/${storeId}/send`, payload),
};
