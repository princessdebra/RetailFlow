import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Business } from "@/lib/api/types";

/* Businesses created during a session (mock mode) are persisted here so an
   onboarding result survives a page refresh. With a real backend this stays
   empty — created businesses come back from the API like any other.

   businessOverrides holds edits made in Settings → Business profile, applied
   on top of either a seeded or created business. A real backend would just
   PUT the business row directly; this is the mock-mode equivalent. */
interface WorkspaceState {
  createdBusinesses: Business[];
  addBusiness: (b: Business) => void;
  businessOverrides: Record<string, Partial<Business>>;
  setBusinessOverride: (id: string, patch: Partial<Business>) => void;
}

const noopStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      createdBusinesses: [],
      addBusiness: (b) =>
        set((s) => ({
          createdBusinesses: [...s.createdBusinesses.filter((x) => x.id !== b.id), b],
        })),
      businessOverrides: {},
      setBusinessOverride: (id, patch) =>
        set((s) => ({
          businessOverrides: {
            ...s.businessOverrides,
            [id]: { ...s.businessOverrides[id], ...patch },
          },
        })),
    }),
    {
      name: "retailflow.workspace",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : noopStorage
      ),
    }
  )
);
