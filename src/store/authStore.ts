import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type User = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
};

type State = {
  user: User | null;
  token: string | null;
  setSession: (user: User, token: string) => void;
  logout: () => void;
};

export const useAuthStore = create<State>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setSession: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'plus-energy-session' },
  ),
);
