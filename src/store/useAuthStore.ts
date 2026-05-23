import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setToken, clearToken } from '../services/api';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      login: (user, token) => {
        setToken(token);
        set({ user, token });
      },
      logout: () => {
        clearToken();
        set({ user: null, token: null });
      },
    }),
    {
      name: 'pf-web-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) setToken(state.token);
      },
    }
  )
);
