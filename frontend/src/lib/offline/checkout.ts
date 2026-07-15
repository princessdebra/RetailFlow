import { salesApi, type CheckoutInput } from "@/lib/api/sales";
import { ApiError } from "@/lib/api/client";
import { computeTotals } from "@/lib/pricing";
import { useAuth } from "@/lib/store/auth";
import { useConnectivity } from "@/lib/store/connectivity";
import type { Sale } from "@/lib/api/sales-types";
import { enqueueSale, queueCounts, type QueuedSale } from "./queue";

/* ============================================================
   Offline-aware checkout. This is the single entry point the payment
   panel calls instead of salesApi.checkout directly.

     • Online  → submit normally. A *server* rejection (ApiError, e.g.
       overselling) is a real error and is re-thrown so the cashier
       fixes it. A *network* failure means the wifi just dropped
       mid-sale — so we queue it instead of losing it.
     • Offline → queue immediately and hand back a provisional receipt
       so the till keeps moving.

   Every submit carries a client_ref; the backend de-duplicates on it,
   so a queued sale that actually committed before the drop won't be
   rung up twice when the queue replays.
   ============================================================ */

function newClientRef(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `off-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function submitSale(businessId: string, input: CheckoutInput): Promise<Sale> {
  const clientRef = input.clientRef ?? newClientRef();
  const withRef: CheckoutInput = { ...input, clientRef };

  if (useConnectivity.getState().online) {
    try {
      return await salesApi.checkout(businessId, withRef);
    } catch (e) {
      // A response with a status = the server spoke; that's a genuine business
      // error (empty cart, oversell, unconfirmed mobile money) — surface it.
      if (e instanceof ApiError) throw e;
      // No status = transport failure. Fall through and queue.
    }
  }

  return queueSale(businessId, withRef, clientRef);
}

async function queueSale(businessId: string, input: CheckoutInput, clientRef: string): Promise<Sale> {
  const totals = computeTotals(input.lines, input.orderDiscount, input.taxRate);
  const cashier = useAuth.getState().session?.user;
  const receiptNo = `OFF-${clientRef.slice(0, 4).toUpperCase()}`;
  const createdAt = new Date().toISOString();

  const record: QueuedSale = {
    clientRef,
    businessId,
    input,
    provisionalReceiptNo: receiptNo,
    total: totals.total,
    createdAt,
    status: "queued",
    error: null,
    attempts: 0,
  };
  await enqueueSale(record);
  await refreshCounts(businessId);

  // A provisional Sale so the receipt screen works exactly as online — flagged
  // `pending` so the UI can say it's saved-but-not-yet-synced.
  return {
    id: clientRef,
    businessId,
    receiptNo,
    lines: input.lines,
    orderDiscount: input.orderDiscount,
    taxRate: input.taxRate,
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal,
    taxTotal: totals.taxTotal,
    total: totals.total,
    tenders: input.tenders,
    customerId: input.customerId,
    customerName: input.customerName,
    cashierId: cashier?.id ?? "offline",
    cashierName: cashier?.name ?? "Offline",
    createdAt,
    pending: true,
  };
}

/** Recompute the queue badge counts for the active business. */
export async function refreshCounts(businessId: string): Promise<void> {
  const counts = await queueCounts(businessId);
  useConnectivity.getState().setCounts(counts);
}
