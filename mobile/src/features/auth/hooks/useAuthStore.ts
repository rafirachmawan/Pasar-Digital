import { create } from 'zustand';
import { setApiAuthToken } from '../../../core/network/apiClient';
import { authApi } from '../api/authApi';
import { AuthUser } from '../api/authTypes';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  registerWithPassword: (name: string, email: string, password: string) => Promise<void>;
  loginDemo: (email?: string, name?: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,

  loginWithPassword: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.loginWithPassword({ email, password });
      setApiAuthToken(session.token);
      set({ user: session.user, token: session.token, isLoading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal masuk ke akun';
      set({ error: message, isLoading: false });
    }
  },

  registerWithPassword: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.registerWithPassword({ name, email, password });
      setApiAuthToken(session.token);
      set({ user: session.user, token: session.token, isLoading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mendaftar';
      set({ error: message, isLoading: false });
    }
  },

  loginDemo: async (email = 'rafi.buyer@gmail.com', name = 'Rafi Pratama') => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.loginWithGoogle({ email, name });
      setApiAuthToken(session.token);
      set({ user: session.user, token: session.token, isLoading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal masuk ke akun';
      set({ error: message, isLoading: false });
    }
  },

  refreshProfile: async () => {
    try {
      const user = await authApi.fetchProfile();
      set({ user });
    } catch {
      // Abaikan jika sesi belum aktif
    }
  },

  logout: () => {
    setApiAuthToken(null);
    set({ user: null, token: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
