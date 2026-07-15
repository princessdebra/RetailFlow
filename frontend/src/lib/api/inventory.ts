import { ApiError } from "./client";
import { authedJson } from "./http";
import { catalogApi } from "./catalog";
import type { Product } from "./catalog-types";
import type {
  AdjustInput,
  InventoryTransaction,
  ReceiveInput,
  TransactionType,
  AdjustmentReason,
} from "./inventory-types";
import { useAuth } from "@/lib/store/auth";

/* ============================================================
   The ledger is append-only. onHand is never stored — it's the
   running sum of a product's transactions. This mirrors the real
   constraint: inventory_transactions rows are immutable audit
   records (type, quantity, who, when); nothing here is ever
   edited or deleted, only appended to.
   ============================================================ */

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

function delay<T>(value: T, ms = 320): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

/* ---------------- session-lifetime ledger, keyed by business ---------------- */
const ledgers = new Map<string, InventoryTransaction[]>();
const seeded = new Set<string>();

function nextId() {
  return `tx_${Math.random().toString(36).slice(2, 10)}`;
}

function append(
  businessId: string,
  entry: Omit<InventoryTransaction, "id" | "businessId" | "createdAt">
): InventoryTransaction {
  const tx: InventoryTransaction = {
    ...entry,
    id: nextId(),
    businessId,
    createdAt: new Date().toISOString(),
  };
  const list = ledgers.get(businessId) ?? [];
  list.push(tx);
  ledgers.set(businessId, list);
  return tx;
}

/** Seed one opening-balance receipt per active product, matching its seeded onHand. */
async function ensureSeeded(businessId: string) {
  if (seeded.has(businessId)) return;
  seeded.add(businessId);
  const products = await catalogApi.listProducts(businessId);
  for (const p of products) {
    if (p.onHand > 0) {
      append(businessId, {
        productId: p.id,
        type: "receipt",
        quantityDelta: p.onHand,
        reason: null,
        note: "Opening stock balance",
        reference: "Initial setup",
        performedBy: "System",
      });
    }
  }
}

function ledgerFor(businessId: string): InventoryTransaction[] {
  return ledgers.get(businessId) ?? [];
}

function actorName(): string {
  return useAuth.getState().session?.user.name ?? "Unknown user";
}

export interface StockLevel {
  product: Product;
  onHand: number;
  lastMovement: string | null; // ISO date of most recent transaction
}

export const inventoryApi = {
  /** Derived stock levels for every active product, computed from the ledger. */
  async listStockLevels(businessId: string): Promise<StockLevel[]> {
    if (!USE_MOCKS) {
      // Backend keeps the fast-read `inventory` table in lockstep with the
      // ledger and returns { product, onHand, lastMovement } per product.
      return authedJson<StockLevel[]>(`/inventory?businessId=${businessId}`);
    }
    await ensureSeeded(businessId);
    const [products, ledger] = await Promise.all([
      catalogApi.listProducts(businessId),
      Promise.resolve(ledgerFor(businessId)),
    ]);
    const sums = new Map<string, { qty: number; last: string | null }>();
    for (const tx of ledger) {
      const cur = sums.get(tx.productId) ?? { qty: 0, last: null };
      cur.qty += tx.quantityDelta;
      if (!cur.last || tx.createdAt > cur.last) cur.last = tx.createdAt;
      sums.set(tx.productId, cur);
    }
    const levels = products
      .filter((p) => p.status === "active")
      .map((p) => {
        const s = sums.get(p.id);
        return { product: p, onHand: s?.qty ?? 0, lastMovement: s?.last ?? null };
      });
    return delay(levels);
  },

  async listTransactions(businessId: string, productId?: string): Promise<InventoryTransaction[]> {
    if (!USE_MOCKS) {
      const query = `businessId=${businessId}${productId ? `&productId=${productId}` : ""}`;
      return authedJson<InventoryTransaction[]>(`/inventory/transactions?${query}`);
    }
    await ensureSeeded(businessId);
    let list = [...ledgerFor(businessId)].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    if (productId) list = list.filter((t) => t.productId === productId);
    return delay(list);
  },

  async receive(businessId: string, input: ReceiveInput): Promise<InventoryTransaction> {
    if (!USE_MOCKS) {
      return authedJson<InventoryTransaction>(`/inventory/receive`, {
        method: "POST",
        body: JSON.stringify({ businessId, ...input }),
      });
    }
    await ensureSeeded(businessId);
    const tx = append(businessId, {
      productId: input.productId,
      type: "receipt",
      quantityDelta: Math.abs(input.quantity),
      reason: null,
      note: null,
      reference: input.reference?.trim() || null,
      performedBy: actorName(),
    });
    return delay(tx);
  },

  async adjust(businessId: string, input: AdjustInput): Promise<InventoryTransaction> {
    if (!USE_MOCKS) {
      return authedJson<InventoryTransaction>(`/inventory/adjust`, {
        method: "POST",
        body: JSON.stringify({ businessId, ...input }),
      });
    }
    await ensureSeeded(businessId);
    const signedQty = input.direction === "increase" ? Math.abs(input.quantity) : -Math.abs(input.quantity);

    // Guard against adjusting below zero — the backend's `quantity >= 0` check constraint.
    const current = (await inventoryApi.listStockLevels(businessId)).find(
      (s) => s.product.id === input.productId
    );
    if (current && current.onHand + signedQty < 0) {
      throw new ApiError(
        422,
        `That would take stock below zero (currently ${current.onHand} on hand).`
      );
    }
    const tx = append(businessId, {
      productId: input.productId,
      type: "adjustment",
      quantityDelta: signedQty,
      reason: input.reason as AdjustmentReason,
      note: input.note?.trim() || null,
      reference: null,
      performedBy: actorName(),
    });
    return delay(tx);
  },

  /**
   * The only path a completed sale uses to touch the ledger: one negative
   * `sale` transaction per line item. Checkout never adjusts stock any
   * other way — this keeps "append-only, derived onHand" centralized here.
   */
  async recordSaleDeduction(businessId: string, productId: string, quantity: number): Promise<InventoryTransaction> {
    if (!USE_MOCKS) {
      // Real backend: this happens server-side inside the POST /sales transaction,
      // wrapped so a failed payment never leaves a half-completed sale.
      throw new ApiError(500, "recordSaleDeduction should not be called directly against a real API.");
    }
    await ensureSeeded(businessId);
    const tx = append(businessId, {
      productId,
      type: "sale",
      quantityDelta: -Math.abs(quantity),
      reason: null,
      note: null,
      reference: null,
      performedBy: actorName(),
    });
    return delay(tx, 0);
  },
};

export type { TransactionType };
