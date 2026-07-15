"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff, RefreshCw, TriangleAlert } from "lucide-react";
import { useConnectivity } from "@/lib/store/connectivity";
import { useActiveBusiness } from "@/lib/hooks";
import { flushQueue } from "@/lib/offline/sync";
import { refreshCounts } from "@/lib/offline/checkout";
import { cn } from "@/lib/utils";

/**
 * Topbar connectivity indicator + the app's single sync driver. It owns the
 * online/offline listeners, keeps the queue badge counts fresh, and drains the
 * offline queue on reconnect (invalidating cached data so stock/sales catch
 * up). Stays invisible when everything's normal — online with an empty queue.
 */
export function ConnectionStatus() {
  const qc = useQueryClient();
  const { business } = useActiveBusiness();
  const businessId = business?.id;
  const online = useConnectivity((s) => s.online);
  const pending = useConnectivity((s) => s.pending);
  const failed = useConnectivity((s) => s.failed);
  const syncing = useConnectivity((s) => s.syncing);
  const setOnline = useConnectivity((s) => s.setOnline);

  const sync = React.useCallback(async () => {
    if (!businessId) return;
    const synced = await flushQueue(businessId);
    if (synced > 0) {
      for (const key of ["stock-levels", "products", "inventory-tx", "customers", "sales"]) {
        qc.invalidateQueries({ queryKey: [key, businessId] });
      }
    }
  }, [businessId, qc]);

  React.useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => {
      setOnline(true);
      void sync();
    };
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [setOnline, sync]);

  // On first load (and when the active business resolves) load queue counts and
  // try to drain anything left from a previous session.
  React.useEffect(() => {
    if (!businessId) return;
    void refreshCounts(businessId);
    if (navigator.onLine) void sync();
  }, [businessId, sync]);

  if (online && pending === 0 && failed === 0) return null;

  if (!online) {
    return (
      <span
        className="flex items-center gap-1.5 rounded-full bg-warning-subtle px-2.5 py-1 text-xs font-medium text-warning"
        title="You're offline. Sales are saved on this device and will sync automatically when you reconnect."
      >
        <WifiOff className="size-3.5" />
        Offline{pending > 0 && ` · ${pending}`}
      </span>
    );
  }

  // Online with something in the queue.
  return (
    <button
      onClick={() => void sync()}
      disabled={syncing}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
        failed > 0 ? "bg-danger-subtle text-danger" : "bg-brand-subtle text-brand hover:brightness-95"
      )}
      title={failed > 0 ? `${failed} offline sale(s) couldn't sync — tap to retry the rest` : "Sync offline sales now"}
    >
      {failed > 0 ? (
        <TriangleAlert className="size-3.5" />
      ) : (
        <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
      )}
      {syncing ? "Syncing…" : failed > 0 ? `${failed} need attention` : `Sync ${pending}`}
    </button>
  );
}
