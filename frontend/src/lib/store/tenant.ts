import { create } from "zustand";

interface TenantState {
  activeBusinessId: string;
  setActiveBusiness: (id: string) => void;
}

/* Active tenant lives in client state. In the real app the JWT pins the
   tenant server-side; switching here re-issues scoped requests. */
export const useTenant = create<TenantState>((set) => ({
  activeBusinessId: "biz_meridian",
  setActiveBusiness: (id) => set({ activeBusinessId: id }),
}));
