package com.retailflow.pos.fiscal.gateway;

import java.time.Instant;

/**
 * A fiscal device's response. {@code signed} true carries the control code,
 * signature, and verification URL; false carries a decline/error reason and the
 * receipt is recorded as failed (retryable) — never blocking the sale itself.
 */
public record FiscalSignResult(
    boolean signed,
    String controlCode,
    String scuId,
    String signature,
    String qrUrl,
    Instant signedAt,
    String message
) {
    public static FiscalSignResult failed(String message) {
        return new FiscalSignResult(false, null, null, null, null, null, message);
    }
}
