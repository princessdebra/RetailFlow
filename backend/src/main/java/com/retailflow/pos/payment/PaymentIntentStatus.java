package com.retailflow.pos.payment;

/**
 * Lifecycle of a mobile-money authorization. Starts {@code pending} the moment
 * the STK prompt is pushed; a provider callback (or the simulator's timer)
 * moves it to {@code confirmed} or {@code failed}; {@code expired} is a prompt
 * the customer never acted on. Only {@code confirmed} — and only once — may
 * back a completed sale.
 */
public enum PaymentIntentStatus {
    pending,
    confirmed,
    failed,
    expired
}
