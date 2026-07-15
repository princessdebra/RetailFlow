import { z } from "zod";

/* ============================================================
   Mobile-money (M-Pesa STK / Paystack) authorization contract.

   A `mobile` tender is no longer trusted on the cashier's word: the
   till opens a PaymentIntent, an STK/collect prompt is pushed to the
   customer's phone, and the sale can only complete once the intent
   reports `confirmed`. Mirrors:
     POST /payments/mobile/initiate
     GET  /payments/mobile/{id}
   ============================================================ */

export const paymentIntentStatusSchema = z.enum([
  "pending",
  "confirmed",
  "failed",
  "expired",
]);
export type PaymentIntentStatus = z.infer<typeof paymentIntentStatusSchema>;

export const paymentIntentSchema = z.object({
  id: z.string(),
  status: paymentIntentStatusSchema,
  provider: z.string(),
  amount: z.number(),
  phone: z.string(),
  receipt: z.string().nullable().optional(),
  failureReason: z.string().nullable().optional(),
  createdAt: z.string().optional(),
});
export type PaymentIntent = z.infer<typeof paymentIntentSchema>;

export interface InitiateMobilePaymentInput {
  phone: string;
  amount: number;
}
