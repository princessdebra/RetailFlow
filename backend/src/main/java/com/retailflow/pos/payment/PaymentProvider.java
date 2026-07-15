package com.retailflow.pos.payment;

/**
 * Which mobile-money rail backs a {@link PaymentIntent}. {@code simulated} is
 * the built-in gateway that needs no credentials — it drives the whole
 * initiate → prompt → confirm flow locally so the feature demos (and tests)
 * without a live provider. {@code mpesa} (Safaricom Daraja STK Push, KE) and
 * {@code paystack} (NG) are the real rails, selected per deployment.
 */
public enum PaymentProvider {
    simulated,
    mpesa,
    paystack
}
