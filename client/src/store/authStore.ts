import { create } from "zustand";
import { authApi } from "../api/modules";
import type { User } from "../types";

const TOKEN_KEY = "tikflow-token";

interface AuthState {
  initialized: boolean;
  loading: boolean;
  token: string | null;
  user: User | null;
  hydrate: () => Promise<void>;
  setSession: (token: string, user: User) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  initialized: false,
  loading: false,
  token: window.localStorage.getItem(TOKEN_KEY),
  user: null,
  hydrate: async () => {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (!token) {
      set({ initialized: true, loading: false, token: null, user: null });
      return;
    }

    set({ loading: true, token });
    try {
      const user = await authApi.me();
      set({ user, initialized: true, loading: false, token });
    } catch {
      window.localStorage.removeItem(TOKEN_KEY);
      set({ initialized: true, loading: false, token: null, user: null });
    }
  },
  setSession: (token, user) => {
    window.localStorage.setItem(TOKEN_KEY, token);
    set({ token, user, initialized: true, loading: false });
  },
  clearSession: () => {
    window.localStorage.removeItem(TOKEN_KEY);
    set({ token: null, user: null, initialized: true, loading: false });
  }
}));

