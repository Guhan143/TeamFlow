import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isInitialized: false,
      isInitializing: false,

      setAuth: (data) =>
        set({
          user: data.user,
          token: data.access_token,
          isAuthenticated: Boolean(data.access_token && data.user),
          isInitialized: true,
          isInitializing: false,
        }),

      setUser: (user) =>
        set({
          user,
          isAuthenticated: Boolean(user),
        }),

      setInitializing: (value) =>
        set({
          isInitializing: value,
        }),

      setInitialized: () =>
        set({
          isInitialized: true,
          isInitializing: false,
        }),

      logout: () =>
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitialized: true,
          isInitializing: false,
        }),
    }),
    {
      name: "teamflow-auth",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);