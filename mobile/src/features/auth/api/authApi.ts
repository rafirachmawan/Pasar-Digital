import { apiGet, apiPost } from '../../../core/network/apiClient';
import { AuthSession, AuthUser } from './authTypes';

export const authApi = {
  loginWithPassword: (payload: { email: string; password: string }) =>
    apiPost<AuthSession>('/auth/login', payload),

  registerWithPassword: (payload: {
    name: string;
    email: string;
    password: string;
  }) => apiPost<AuthSession>('/auth/register', payload),

  loginWithGoogle: (payload: {
    email: string;
    name: string;
    id_token?: string;
    access_token?: string;
  }) => apiPost<AuthSession>('/auth/google', payload),

  fetchProfile: () => apiGet<AuthUser>('/auth/me'),

  updateAvatar: (avatar_base64: string) =>
    apiPost<AuthUser>('/auth/avatar', { avatar_base64 }),
};
