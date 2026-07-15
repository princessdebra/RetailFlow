package com.retailflow.pos.payment.gateway;

import com.retailflow.pos.payment.PaymentProvider;

/**
 * A mobile-money rail the till can push a payment prompt to. Each provider
 * (simulator, M-Pesa Daraja, Paystack) implements this; {@code MobileMoneyService}
 * selects the one matching the configured {@link PaymentProvider} and never
 * cares how the prompt is delivered.
 *
 * <p>Implementations only <em>request</em> the prompt — confirmation arrives
 * asynchronously (a provider webhook, or the simulator's timer) and is applied
 * to the {@code payment_intents} row out of band, so nothing here blocks the
 * cashier on the customer's phone.
 */
public interface MobileMoneyGateway {

    PaymentProvider provider();

    /**
     * Ask the rail to prompt the customer. Returns the provider's correlation
     * id on acceptance, or an un-accepted result (with a reason) if the rail
     * rejected the request outright — never throws for a normal decline.
     */
    StkPushResult push(StkPushRequest request);
}
