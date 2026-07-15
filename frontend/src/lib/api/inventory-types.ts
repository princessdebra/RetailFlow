import { z } from "zod";

/* ============================================================
   Inventory contract. The ledger is the source of truth — onHand
   is always derived by summing a product's transactions, never
   edited directly. Mirrors:
     GET  /inventory                  (derived stock list)
     POST /inventory/receive          (+ qty, type=receipt)
     POST /inventory/adjust           (± qty, type=adjustment, reason required)
   Every row is immutable once written (audit_logs / inventory_transactions).
   ============================================================ */

export const adjustmentReasonSchema = z.enum([
  "damaged",
  "expired",
  "theft_or_loss",
  "correction",
  "other",
]);
export type AdjustmentReason = z.infer<typeof adjustmentReasonSchema>;

export const transactionTypeSchema = z.enum(["receipt", "adjustment", "sale", "po_receipt"]);
export type TransactionType = z.infer<typeof transactionTypeSchema>;

export const inventoryTransactionSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  productId: z.string(),
  type: transactionTypeSchema,
  /** Signed: positive = stock in, negative = stock out. */
  quantityDelta: z.number().int(),
  reason: adjustmentReasonSchema.nullable(), // only set for type === "adjustment"
  note: z.string().nullable(),
  reference: z.string().nullable(), // e.g. supplier name on a receipt
  performedBy: z.string(), // user name, denormalized for display
  createdAt: z.string(),
});
export type InventoryTransaction = z.infer<typeof inventoryTransactionSchema>;

export const receiveInputSchema = z.object({
  productId: z.string().min(1, "Pick a product"),
  quantity: z.coerce.number().int().min(1, "Enter at least 1"),
  reference: z.string().optional(),
});
export type ReceiveInput = z.infer<typeof receiveInputSchema>;

export const adjustInputSchema = z.object({
  productId: z.string().min(1, "Pick a product"),
  direction: z.enum(["increase", "decrease"]),
  quantity: z.coerce.number().int().min(1, "Enter at least 1"),
  reason: adjustmentReasonSchema,
  note: z.string().optional(),
});
export type AdjustInput = z.infer<typeof adjustInputSchema>;

export const ADJUSTMENT_REASON_LABEL: Record<AdjustmentReason, string> = {
  damaged: "Damaged",
  expired: "Expired",
  theft_or_loss: "Theft / loss",
  correction: "Stock count correction",
  other: "Other",
};
