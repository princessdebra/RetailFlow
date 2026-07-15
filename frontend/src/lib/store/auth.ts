import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { User } from "@/lib/api/types";

export interface Session {
  accessToken: string;
  user: User;
  businessIds: string[];
}

interface AuthState {
  session: Session | null;
  /** False until localStorage has been read — guards stop flicker/false redirects. */
  hydrated: boolean;
  signIn: (session: Session) => void;
  signOut: () => void;
}

const noopStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      hydrated: false,
      signIn: (session) => set({ session }),
      signOut: () => set({ session: null }),
    }),
    {
      name: "retailflow.session",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : noopStorage
      ),
      partialize: (s) => ({ session: s.session }),
    }
  )
);

// Flip `hydrated` once persistence has settled. This runs after `useAuth` is
// assigned, so it avoids the temporal-dead-zone trap of setting it from inside
// `onRehydrateStorage` — with synchronous localStorage that callback fires
// during create(), before `useAuth` exists, and the resulting throw is swallowed
// (leaving hydrated stuck false and route guards spinning forever).
const markHydrated = () => useAuth.setState({ hydrated: true });
if (useAuth.persist.hasHydrated()) markHydrated();
useAuth.persist.onFinishHydration(markHydrated);
