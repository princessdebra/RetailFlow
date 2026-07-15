import type { SaleLine, DiscountType } from "./api/sales-types";

/* ============================================================
   Pricing order (matches how the receipt breaks it down):
     1. line subtotal = unitPrice * quantity
     2. line discount applied per line
     3. sum of discounted lines = subtotal-after-line-discounts
     4. order-level discount applied to that sum
     5. tax applied to the post-discount amount
     6. total = post-discount + tax
   Kept dependency-free so it's trivially unit-testable and so the
   backend can implement the identical order without guessing.
   ============================================================ */

export interface Discount {
  type: DiscountType;
  value: number;
}

function applyDiscount(amount: number, discount: Discount | null): number {
  if (!discount || discount.value <= 0) return 0;
  const raw = discount.type === "percent" ? amount * (discount.value / 100) : discount.value;
  return Math.min(Math.max(raw, 0), amount); // never discount past zero
}

export function lineGross(line: SaleLine): number {
  return line.unitPrice * line.quantity;
}

export function lineDiscountAmount(line: SaleLine): number {
  return applyDiscount(lineGross(line), line.discount);
}

export function lineNet(line: SaleLine): number {
  return lineGross(line) - lineDiscountAmount(line);
}

export interface CartTotals {
  subtotal: number; // sum of line gross, before any discount
  lineDiscountTotal: number;
  orderDiscountAmount: number;
  discountTotal: number; // line + order discounts combined
  taxableAmount: number; // subtotal - all discounts
  taxTotal: number;
  total: number;
}

export function computeTotals(
  lines: SaleLine[],
  orderDiscount: Discount | null,
  taxRate: number
): CartTotals {
  const subtotal = round2(lines.reduce((sum, l) => sum + lineGross(l), 0));
  const lineDiscountTotal = round2(lines.reduce((sum, l) => sum + lineDiscountAmount(l), 0));
  const afterLineDiscounts = subtotal - lineDiscountTotal;
  const orderDiscountAmount = round2(applyDiscount(afterLineDiscounts, orderDiscount));
  const taxableAmount = round2(afterLineDiscounts - orderDiscountAmount);
  const taxTotal = round2(taxableAmount * taxRate);
  const total = round2(taxableAmount + taxTotal);
  return {
    subtotal,
    lineDiscountTotal,
    orderDiscountAmount,
    discountTotal: round2(lineDiscountTotal + orderDiscountAmount),
    taxableAmount,
    taxTotal,
    total,
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function tenderedTotal(amounts: number[]): number {
  return round2(amounts.reduce((a, b) => a + b, 0));
}
