import { create } from "zustand";

interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  density: "comfortable" | "compact";
  toggleDensity: () => void;
}

export const useUi = create<UiState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  density: "comfortable",
  toggleDensity: () =>
    set((s) => ({ density: s.density === "comfortable" ? "compact" : "comfortable" })),
}));
