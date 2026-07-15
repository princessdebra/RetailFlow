import { z } from "zod";

/* ============================================================
   Customer contract. Phone is unique per business (the brief's
   composite-unique requirement). Loyalty points are auto-calculated
   from purchase totals — 1 point per currency unit spent, redeemable
   logic deferred to Phase 2. Mirrors:
     GET    /customers         (?q & pagination)
     POST   /customers
     PUT    /customers/{id}
     GET    /customers/{id}/purchases
   ============================================================ */

export const customerSchema = z.object({
  id: z.string(),
  businessId: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  loyaltyPoints: z.number(),
  totalSpent: z.number(),
  visitCount: z.number(),
  createdAt: z.string(),
});
export type Customer = z.infer<typeof customerSchema>;

export const customerInputSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z
    .string()
    .min(1, "Phone number is required")
    .regex(/^[+\d][\d\s\-()]{5,}$/, "Enter a valid phone number"),
  email: z.string().email("Enter a valid email").or(z.literal("")).optional(),
});
export type CustomerInput = z.infer<typeof customerInputSchema>;

export const purchaseHistoryRowSchema = z.object({
  saleId: z.string(),
  receiptNo: z.string(),
  total: z.number(),
  itemCount: z.number(),
  pointsEarned: z.number(),
  createdAt: z.string(),
});
export type PurchaseHistoryRow = z.infer<typeof purchaseHistoryRowSchema>;
