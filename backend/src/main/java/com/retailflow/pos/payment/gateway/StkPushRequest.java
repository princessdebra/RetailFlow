package com.retailflow.pos.payment.gateway;

import java.math.BigDecimal;

/**
 * What the till hands a rail to prompt a customer. {@code accountRef} is the
 * intent id — it flows back on the provider callback so we can correlate the
 * confirmation to the right {@code payment_intents} row.
 */
public record StkPushRequest(
    String intentId,
    String businessId,
    BigDecimal amount,
    String phone,
    String accountRef,
    String description
) {}
