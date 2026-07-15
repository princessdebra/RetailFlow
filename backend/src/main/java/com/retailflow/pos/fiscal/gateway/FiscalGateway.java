package com.retailflow.pos.fiscal.gateway;

import com.retailflow.pos.fiscal.FiscalProvider;

/**
 * A tax-authority rail that signs a sale into a fiscal receipt. Each provider
 * (simulator, KRA eTIMS, FIRS) implements this; {@code FiscalService} selects
 * the configured one. Implementations never throw for a normal decline —
 * signing must never take the checkout down with it — they return an
 * un-{@code signed} result instead.
 */
public interface FiscalGateway {

    FiscalProvider provider();

    FiscalSignResult sign(FiscalInvoiceRequest request);
}
