import { z } from "zod";

/* ============================================================
   POS / sales contract. A completed sale is the one place that
   writes a `sale` transaction to the inventory ledger for every
   line — checkout never edits stock directly, it only appends.
   Mirrors:
     GET  /sales            (?cashierId & date range & pagination)
     POST /sales            (the checkout submit)
     GET  /sales/{id}
   ============================================================ */

export const paymentMethodSchema = z.enum(["cash", "card", "mobile", "transfer"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const discountTypeSchema = z.enum(["percent", "fixed"]);
export type DiscountType = z.infer<typeof discountTypeSchema>;

export const tenderSchema = z.object({
  method: paymentMethodSchema,
  amount: z.number().positive(),
  /** For `mobile` tenders: the confirmed PaymentIntent that backs this amount. */
  intentId: z.string().optional(),
});
export type Tender = z.infer<typeof tenderSchema>;

export const saleLineSchema = z.object({
  productId: z.string(),
  name: z.string(),
  sku: z.string(),
  unitPrice: z.number(),
  quantity: z.number().int().positive(),
  /** Line-level discount, applied before order-level discount and tax. */
  discount: z.object({ type: discountTypeSchema, value: z.number().min(0) }).nullable(),
});
export type SaleLine = z.infer<typeof saleLineSchema>;

/** Tax-authority signature (KRA eTIMS / FIRS) attached to a sale. */
export const fiscalReceiptSchema = z.object({
  provider: z.string(),
  status: z.enum(["signed", "failed", "pending"]),
  controlCode: z.string().nullable().optional(),
  scuId: z.string().nullable().optional(),
  signature: z.string().nullable().optional(),
  qrUrl: z.string().nullable().optional(),
  signedAt: z.string().nullable().optional(),
  failureReason: z.string().nullable().optional(),
});
export type FiscalReceipt = z.infer<typeof fiscalReceiptSchema>;

export const saleSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  receiptNo: z.string(),
  lines: z.array(saleLineSchema),
  orderDiscount: z.object({ type: discountTypeSchema, value: z.number().min(0) }).nullable(),
  taxRate: z.number(),
  subtotal: z.number(),
  discountTotal: z.number(),
  taxTotal: z.number(),
  total: z.number(),
  tenders: z.array(tenderSchema),
  customerId: z.string().nullable(),
  customerName: z.string().nullable(),
  cashierId: z.string(),
  cashierName: z.string(),
  createdAt: z.string(),
  /** Client-only: true for a sale saved offline that hasn't synced yet. */
  pending: z.boolean().optional(),
  /** Tax-authority signature; null until the sale is fiscalized. */
  fiscal: fiscalReceiptSchema.nullable().optional(),
});
export type Sale = z.infer<typeof saleSchema>;

/** A parked cart — Hold/resume, scoped per cashier in mock mode. */
export interface HeldCart {
  id: string;
  label: string;
  lines: SaleLine[];
  orderDiscount: { type: DiscountType; value: number } | null;
  customerId: string | null;
  customerName: string | null;
  heldAt: string;
}
