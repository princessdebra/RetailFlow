package com.retailflow.pos.sales;

import java.math.BigDecimal;

/**
 * Input to {@link PricingCalculator} for one cart line — deliberately
 * decoupled from any JPA entity or request DTO so the calculator stays a
 * pure, dependency-free utility, exactly like the frontend's pricing.ts.
 */
public record PricingLine(BigDecimal unitPrice, int quantity, Discount discount) {
}
