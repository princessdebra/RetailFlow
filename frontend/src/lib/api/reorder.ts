import { salesApi } from "./sales";
import { inventoryApi, type StockLevel } from "./inventory";
import type { Sale } from "./sales-types";

/* ============================================================
   Smart reorder — a read model, not a store. Like the dashboard
   (reportsApi.dashboardSummary), it's composed on the client from
   the real sales + stock ledgers, so it works identically in mock
   and real mode with no dedicated backend endpoint.

   It answers the shopkeeper's actual question — "what am I about to
   run out of, and how much should I buy?" — by pairing each product's
   on-hand level with the pace it's been selling.
   ============================================================ */

/** Trailing window used to measure sales pace. */
const WINDOW_DAYS = 30;
/**
 * Minimum denominator when averaging pace. Without it, a shop with one busy day
 * of history would read that day as its permanent daily rate and over-order
 * wildly; assuming at least a week of context keeps early suggestions sane and
 * conservative. Once real history builds up this has no effect.
 */
const MIN_SPAN_DAYS = 7;
/** Restock target: buy up to this many days of cover. */
const COVER_TARGET_DAYS = 21;
/** Flag a product once it has this many days of stock left or fewer. */
const LOW_COVER_DAYS = 7;
/** …and treat it as critical at this few. */
const CRITICAL_DAYS = 3;
const DAY_MS = 86_400_000;

export type ReorderUrgency = "out" | "critical" | "low";

export interface ReorderSuggestion {
  productId: string;
  name: string;
  sku: string;
  icon: string;
  onHand: number;
  reorderLevel: number;
  costPrice: number;
  /** Units sold per day over the window (0 if none). */
  dailyVelocity: number;
  /** Estimated days of stock left; null when there are no recent sales. */
  daysOfCover: number | null;
  /** How many units to buy to reach the cover target (always > 0 here). */
  suggestedQty: number;
  urgency: ReorderUrgency;
}

/** Pure: given stock levels and sales, work out what needs reordering. */
export function computeReorder(levels: StockLevel[], sales: Sale[]): ReorderSuggestion[] {
  const now = Date.now();
  const windowStart = now - WINDOW_DAYS * DAY_MS;

  const unitsByProduct = new Map<string, number>();
  let earliest = now;
  for (const sale of sales) {
    const t = Date.parse(sale.createdAt);
    if (Number.isNaN(t) || t < windowStart) continue;
    if (t < earliest) earliest = t;
    for (const line of sale.lines) {
      unitsByProduct.set(line.productId, (unitsByProduct.get(line.productId) ?? 0) + line.quantity);
    }
  }
  // Divide by the history we actually have (7–30 days), so a shop open a week
  // isn't treated as selling nothing for the other three — while a single busy
  // day can't masquerade as the permanent daily rate.
  const spanDays = Math.min(WINDOW_DAYS, Math.max(MIN_SPAN_DAYS, Math.ceil((now - earliest) / DAY_MS)));

  const suggestions: ReorderSuggestion[] = [];
  for (const lvl of levels) {
    const p = lvl.product;
    const onHand = lvl.onHand;
    const units = unitsByProduct.get(p.id) ?? 0;
    const dailyVelocity = units / spanDays;
    const daysOfCover = dailyVelocity > 0 ? onHand / dailyVelocity : null;

    const lowStock = onHand <= p.reorderLevel;
    const runningOut = daysOfCover !== null && daysOfCover <= LOW_COVER_DAYS;
    if (!lowStock && !runningOut) continue;

    const targetStock = Math.max(
      dailyVelocity > 0 ? Math.ceil(dailyVelocity * COVER_TARGET_DAYS) : p.reorderLevel * 2,
      p.reorderLevel + 1
    );
    const suggestedQty = Math.max(targetStock - onHand, 0);
    if (suggestedQty <= 0) continue;

    const urgency: ReorderUrgency =
      onHand === 0 ? "out" : daysOfCover !== null && daysOfCover <= CRITICAL_DAYS ? "critical" : "low";

    suggestions.push({
      productId: p.id,
      name: p.name,
      sku: p.sku,
      icon: p.icon ?? "package",
      onHand,
      reorderLevel: p.reorderLevel,
      costPrice: p.costPrice,
      dailyVelocity: Math.round(dailyVelocity * 10) / 10,
      daysOfCover: daysOfCover === null ? null : Math.round(daysOfCover * 10) / 10,
      suggestedQty,
      urgency,
    });
  }

  const rank: Record<ReorderUrgency, number> = { out: 0, critical: 1, low: 2 };
  suggestions.sort((a, b) => {
    if (rank[a.urgency] !== rank[b.urgency]) return rank[a.urgency] - rank[b.urgency];
    const ac = a.daysOfCover ?? Infinity;
    const bc = b.daysOfCover ?? Infinity;
    if (ac !== bc) return ac - bc;
    return a.name.localeCompare(b.name);
  });
  return suggestions;
}

export const reorderApi = {
  async list(businessId: string): Promise<ReorderSuggestion[]> {
    const [levels, sales] = await Promise.all([
      inventoryApi.listStockLevels(businessId),
      salesApi.listSales(businessId),
    ]);
    return computeReorder(levels, sales);
  },
};
