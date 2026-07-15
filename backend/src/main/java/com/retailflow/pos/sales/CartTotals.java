package com.retailflow.pos.sales;

import java.math.BigDecimal;

/** Mirrors the frontend's CartTotals shape exactly. */
public record CartTotals(
    BigDecimal subtotal,
    BigDecimal lineDiscountTotal,
    BigDecimal orderDiscountAmount,
    BigDecimal discountTotal,
    BigDecimal taxableAmount,
    BigDecimal taxTotal,
    BigDecimal total
) {
}
