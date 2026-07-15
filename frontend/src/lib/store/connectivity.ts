import { create } from "zustand";

/**
 * Live connectivity + offline-sale-queue state, shared by the topbar badge,
 * the payment panel, and the (non-React) sync engine. `online` mirrors the
 * browser's connectivity; `pending` / `failed` count sales sitting in the
 * IndexedDB queue for the active business.
 */
interface ConnectivityState {
  online: boolean;
  /** Queued sales waiting to sync. */
  pending: number;
  /** Queued sales the server rejected on sync — need a human. */
  failed: number;
  syncing: boolean;
  setOnline: (v: boolean) => void;
  setSyncing: (v: boolean) => void;
  setCounts: (c: { pending: number; failed: number }) => void;
}

export const useConnectivity = create<ConnectivityState>((set) => ({
  // Optimistic default so SSR/first paint doesn't flash "offline"; corrected
  // from navigator.onLine on mount.
  online: true,
  pending: 0,
  failed: 0,
  syncing: false,
  setOnline: (v) => set({ online: v }),
  setSyncing: (v) => set({ syncing: v }),
  setCounts: ({ pending, failed }) => set({ pending, failed }),
}));
