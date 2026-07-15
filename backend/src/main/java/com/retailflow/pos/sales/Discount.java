package com.retailflow.pos.sales;

import java.math.BigDecimal;

/** A line- or order-level discount: a type (percent/fixed) and a value. */
public record Discount(DiscountType type, BigDecimal value) {
}
