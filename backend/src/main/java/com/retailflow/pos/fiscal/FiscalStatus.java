package com.retailflow.pos.fiscal;

/**
 * Signing state of a sale's fiscal receipt. {@code signed} carries a valid
 * control code + signature; {@code failed} means the device was unreachable or
 * rejected it (retryable); {@code pending} is reserved for a sale awaiting
 * signing (e.g. queued while the device is offline).
 */
public enum FiscalStatus {
    signed,
    failed,
    pending
}
