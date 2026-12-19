import { create } from 'zustand';
import { setApiAuthToken } from '../../../core/network/apiClient';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../../../core/storage/tokenStorage';
import { authApi } from '../api/authApi';
import { AuthUser } from '../api/authTypes';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  hasEnteredApp: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  searchFocusTrigger: number;
  enterAsGuest: () => void;
  triggerSearchFocus: () => void;
  hydrateSession: () => Promise<void>;
  loginWithPassword: (email: string, password: string) => Promise<boolean>;
  registerWithPassword: (
    name: string,
    email: string,
    password: string
  ) => Promise<boolean>;
  loginDemo: (
    email?: string,
    name?: string,
    idToken?: string,
    accessToken?: string
  ) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  updateAvatar: (avatarBase64: string) => Promise<AuthUser>;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  hasEnteredApp: false,
  isHydrated: false,
  isLoading: false,
  error: null,
  searchFocusTrigger: 0,

  enterAsGuest: () => set({ hasEnteredApp: true }),

  triggerSearchFocus: () =>
    set((state) => ({ searchFocusTrigger: state.searchFocusTrigger + 1 })),

  hydrateSession: async () => {
    const savedToken = await getStoredToken();
    if (!savedToken) {
      set({ isHydrated: true });
      return;
    }
    setApiAuthToken(savedToken);
    try {
      const user = await authApi.fetchProfile();
      set({
        user,
        token: savedToken,
        hasEnteredApp: true,
        isHydrated: true,
      });
    } catch {
      setApiAuthToken(null);
      await clearStoredToken();
      set({
        user: null,
        token: null,
        isHydrated: true,
      });
    }
  },

  loginWithPassword: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.loginWithPassword({ email, password });
      setApiAuthToken(session.token);
      await setStoredToken(session.token);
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
      await setStoredToken(session.token);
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
    idToken,
    accessToken
  ) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authApi.loginWithGoogle({
        email,
        name,
        id_token: idToken,
        access_token: accessToken,
      });
      setApiAuthToken(session.token);
      await setStoredToken(session.token);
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

  updateAvatar: async (avatarBase64: string) => {
    const updated = await authApi.updateAvatar(avatarBase64);
    set({ user: updated });
    return updated;
  },

  logout: () => {
    setApiAuthToken(null);
    void clearStoredToken();
    set({ user: null, token: null, error: null, hasEnteredApp: true });
  },

  clearError: () => set({ error: null }),
}));
