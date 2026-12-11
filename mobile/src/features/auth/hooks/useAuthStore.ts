import { create } from 'zustand';
import { setApiAuthToken } from '../../../core/network/apiClient';
import { authApi } from '../api/authApi';
import { AuthUser } from '../api/authTypes';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  hasEnteredApp: boolean;
  isLoading: boolean;
  error: string | null;
  enterAsGuest: () => void;
  loginWithPassword: (email: string, password: string) => Promise<boolean>;
  registerWithPassword: (
    name: string,
    email: string,
    password: string
  ) => Promise<boolean>;
  loginDemo: (
    email?: string,
    name?: string,
    idToken?: string
  ) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  hasEnteredApp: false,
  isLoading: false,
  error: null,

  enterAsGuest: () => set({ hasEnteredApp: true }),

  loginWithPassword: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.loginWithPassword({ email, password });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        token: session.token,
        hasEnteredApp: true,
        isLoading: false,
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal masuk ke akun';
      set({ error: message, isLoading: false });
      return false;
    }
  },

  registerWithPassword: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.registerWithPassword({ name, email, password });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        token: session.token,
        hasEnteredApp: true,
        isLoading: false,
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mendaftar';
      set({ error: message, isLoading: false });
      return false;
    }
  },

  loginDemo: async (
    email = 'rafi.buyer@gmail.com',
    name = 'Rafi Pratama',
    idToken
  ) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.loginWithGoogle({
        email,
        name,
        id_token: idToken,
      });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        token: session.token,
        hasEnteredApp: true,
        isLoading: false,
      });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal masuk ke akun';
      set({ error: message, isLoading: false });
      return false;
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
    set({ user: null, token: null, error: null, hasEnteredApp: true });
  },

  clearError: () => set({ error: null }),
}));
