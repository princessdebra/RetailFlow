import { ApiError } from "./client";
import { authedJson } from "./http";
import {
  paymentIntentSchema,
  type PaymentIntent,
  type InitiateMobilePaymentInput,
} from "./payments-types";

/* ============================================================
   Mobile-money authorization. Same mock/real switch as every other
   api module: in mock mode the whole STK flow is simulated in-memory
   (initiate → a few seconds "on the phone" → confirmed), so the
   feature demos with no backend and no Daraja/Paystack credentials.
   ============================================================ */

const USE_MOCKS = (process.env.NEXT_PUBLIC_USE_MOCKS ?? "true") === "true";

/** Seconds the mock waits, mimicking the customer reaching for their phone. */
const MOCK_CONFIRM_SECONDS = 5;

interface MockIntent extends PaymentIntent {
  _confirmAfter: number; // epoch ms; when a pending prompt flips to confirmed
}
const mockIntents = new Map<string, MockIntent>();

function mockId() {
  return `pi_${Math.random().toString(36).slice(2, 10)}`;
}

/** Numbers ending in 0000 "decline" — a deliberate hook for demoing the failure path. */
function mockShouldFail(phone: string): boolean {
  return /0000$/.test(phone.replace(/\D/g, ""));
}

export const paymentsApi = {
  async initiateMobile(input: InitiateMobilePaymentInput): Promise<PaymentIntent> {
    if (!input.phone.trim()) {
      throw new ApiError(422, "Enter the customer's phone number.");
    }

    if (USE_MOCKS) {
      const id = mockId();
      const intent: MockIntent = {
        id,
        status: "pending",
        provider: "simulated",
        amount: input.amount,
        phone: input.phone.trim(),
        receipt: null,
        failureReason: null,
        createdAt: new Date().toISOString(),
        _confirmAfter: Date.now() + MOCK_CONFIRM_SECONDS * 1000,
      };
      mockIntents.set(id, intent);
      return { ...toPublic(intent) };
    }

    return authedJson<PaymentIntent>(`/payments/mobile/initiate`, {
      method: "POST",
      body: JSON.stringify(input),
    }).then((d) => paymentIntentSchema.parse(d));
  },

  async getMobileStatus(intentId: string): Promise<PaymentIntent> {
    if (USE_MOCKS) {
      const intent = mockIntents.get(intentId);
      if (!intent) throw new ApiError(404, "Payment not found.");
      if (intent.status === "pending" && Date.now() >= intent._confirmAfter) {
        if (mockShouldFail(intent.phone)) {
          intent.status = "failed";
          intent.failureReason = "Customer cancelled the prompt.";
        } else {
          intent.status = "confirmed";
          intent.receipt = "SIM" + intentId.slice(-6).toUpperCase();
        }
      }
      return { ...toPublic(intent) };
    }

    return authedJson<PaymentIntent>(`/payments/mobile/${intentId}`).then((d) =>
      paymentIntentSchema.parse(d)
    );
  },
};

function toPublic(m: MockIntent): PaymentIntent {
  // Drop the internal timer field before it leaves the module.
  const { _confirmAfter: _drop, ...rest } = m;
  void _drop;
  return rest;
}
