import { salesApi } from "@/lib/api/sales";
import { ApiError } from "@/lib/api/client";
import { useConnectivity } from "@/lib/store/connectivity";
import { allQueuedSales, removeQueuedSale, updateQueuedSale } from "./queue";
import { refreshCounts } from "./checkout";

/* ============================================================
   Drains the offline queue back to the server. Runs on reconnect and
   on app load. Because every replay carries its client_ref, the
   backend collapses a "committed but never acknowledged" sale to the
   existing one instead of duplicating it.
   ============================================================ */

let flushing = false;

/**
 * Replay every queued sale for the business. Returns how many synced so the
 * caller can refresh cached queries. A server rejection parks that sale as
 * `error` (a human decides); a transport failure stops the run — we're offline
 * again — and the rest stay queued for next time.
 */
export async function flushQueue(businessId: string): Promise<number> {
  if (flushing || !useConnectivity.getState().online) return 0;
  flushing = true;
  useConnectivity.getState().setSyncing(true);

  let synced = 0;
  try {
    const items = await allQueuedSales(businessId);
    for (const item of items) {
      if (item.status === "error") continue; // parked — don't auto-retry a rejection
      try {
        await salesApi.checkout(item.businessId, item.input);
        await removeQueuedSale(item.clientRef);
        synced += 1;
      } catch (e) {
        if (e instanceof ApiError) {
          await updateQueuedSale({
            ...item,
            status: "error",
            error: e.message,
            attempts: item.attempts + 1,
          });
        } else {
          break; // network dropped again — leave the rest queued
        }
      }
    }
  } finally {
    await refreshCounts(businessId);
    useConnectivity.getState().setSyncing(false);
    flushing = false;
  }
  return synced;
}
