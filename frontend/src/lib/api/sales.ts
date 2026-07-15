import { ApiError } from "./client";
import { authedJson } from "./http";
import { inventoryApi } from "./inventory";
import { customerApi } from "./customers";
import { computeTotals } from "@/lib/pricing";
import { useAuth } from "@/lib/store/auth";
import type { Sale, SaleLine, Tender, DiscountType } from "./sales-types";

/* ============================================================
   Checkout submit. A completed sale:
     1. validates every line still fits available stock
     2. writes a `sale` transaction (negative delta) to the ledger
        for each line — the only place outside Inventory's manual
        tools that the ledger is appended to
     3. records the Sale itself for receipts / reporting
   Wrapped so a failed payment never leaves a half-completed sale —
   the mock throws before any ledger writes if anything fails first.
   ============================================================ */

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function delay<T>(value: T, ms = 500): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

const salesStore = new Map<string, Sale[]>();
let receiptSeq = 10500;

function nextReceiptNo(): string {
  receiptSeq += 1;
  return `R-${receiptSeq}`;
}

export interface CheckoutInput {
  lines: SaleLine[];
  orderDiscount: { type: DiscountType; value: number } | null;
  taxRate: number;
  tenders: Tender[];
  customerId: string | null;
  customerName: string | null;
  /** Idempotency key for offline-replayed sales; ignored by mock mode. */
  clientRef?: string;
}

export const salesApi = {
  async checkout(businessId: string, input: CheckoutInput): Promise<Sale> {
    if (input.lines.length === 0) {
      throw new ApiError(422, "The cart is empty.");
    }

    const totals = computeTotals(input.lines, input.orderDiscount, input.taxRate);
    const tendered = input.tenders.reduce((sum, t) => sum + t.amount, 0);
    if (Math.round(tendered * 100) < Math.round(totals.total * 100)) {
      throw new ApiError(422, "Amount tendered is less than the total due.");
    }

    // Mirror the backend's anti-fraud gate: a mobile tender only counts if it
    // carries a confirmed payment intent. The UI won't submit one otherwise,
    // but enforce it here too so the two modes behave identically.
    for (const t of input.tenders) {
      if (t.method === "mobile" && !t.intentId) {
        throw new ApiError(
          422,
          "Mobile-money tenders must be confirmed on the customer's phone first."
        );
      }
    }

    if (USE_MOCKS) {
      // 1) validate stock for every line before writing anything (atomicity).
      const levels = await inventoryApi.listStockLevels(businessId);
      const byId = new Map(levels.map((l) => [l.product.id, l.onHand]));
      for (const line of input.lines) {
        const available = byId.get(line.productId) ?? 0;
        if (line.quantity > available) {
          throw new ApiError(
            409,
            `${line.name} only has ${available} in stock — reduce the quantity.`
          );
        }
      }

      const session = useAuth.getState().session;
      const cashier = session?.user;

      // 2) append a sale transaction per line (negative delta), then 3) record the sale.
      for (const line of input.lines) {
        await inventoryApi.recordSaleDeduction(businessId, line.productId, line.quantity);
      }

      const sale: Sale = {
        id: `sale_${Date.now()}`,
        businessId,
        receiptNo: nextReceiptNo(),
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
        cashierId: cashier?.id ?? "unknown",
        cashierName: cashier?.name ?? "Unknown",
        createdAt: new Date().toISOString(),
      };
      const list = salesStore.get(businessId) ?? [];
      list.unshift(sale);
      salesStore.set(businessId, list);

      // Update the customer's loyalty points / visit count if one was attached.
      if (sale.customerId) {
        customerApi.recordPurchase(businessId, sale.customerId, sale.total);
      }

      return delay(sale);
    }

    // Real backend: the whole sale (stock deduction, payments, loyalty) is one
    // server-side transaction. The client only sends the cart and tenders.
    return authedJson<Sale>(`/sales`, {
      method: "POST",
      body: JSON.stringify({ businessId, ...input }),
    });
  },

  async listSales(businessId: string): Promise<Sale[]> {
    if (USE_MOCKS) return delay([...(salesStore.get(businessId) ?? [])]);
    return authedJson<Sale[]>(`/sales?businessId=${businessId}`);
  },
};
