package com.retailflow.pos.payment.gateway;

/**
 * Outcome of asking a rail to prompt the customer — NOT the payment outcome
 * (that arrives later, async). {@code accepted} means the prompt reached the
 * customer's phone; {@code providerRef} is the rail's correlation id;
 * {@code message} carries a decline reason when {@code accepted} is false.
 */
public record StkPushResult(boolean accepted, String providerRef, String message) {

    public static StkPushResult accepted(String providerRef) {
        return new StkPushResult(true, providerRef, null);
    }

    public static StkPushResult rejected(String message) {
        return new StkPushResult(false, null, message);
    }
}
