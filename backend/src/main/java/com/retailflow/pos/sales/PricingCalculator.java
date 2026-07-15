package com.retailflow.pos.sales;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * A direct port of the frontend's {@code pricing.ts} — same order of
 * operations (line discount → order discount → tax), and deliberately the
 * SAME rounding points: individual line gross/discount amounts are
 * accumulated UNROUNDED, and only the aggregated sums are rounded to 2
 * decimal places. Rounding per-line before summing would produce different
 * totals than the frontend showed the cashier before they paid, for any
 * multi-line cart with fractional-cent line discounts — that mismatch is
 * exactly what this port is trying to avoid.
 *
 * The frontend's version of this file was unit-tested against 24
 * hand-computed cases (including a real bug the tests caught — see that
 * history in the frontend repo). This port is tested the same way, against
 * the same scenarios translated to Java — see PricingCalculatorTest.
 */
public final class PricingCalculator {

    private PricingCalculator() {
    }

    public static CartTotals computeTotals(List<PricingLine> lines, Discount orderDiscount, BigDecimal taxRate) {
        BigDecimal subtotalRaw = BigDecimal.ZERO;
        BigDecimal lineDiscountRaw = BigDecimal.ZERO;
        for (PricingLine line : lines) {
            BigDecimal gross = lineGross(line);
            subtotalRaw = subtotalRaw.add(gross);
            lineDiscountRaw = lineDiscountRaw.add(applyDiscount(gross, line.discount()));
        }

        BigDecimal subtotal = round2(subtotalRaw);
        BigDecimal lineDiscountTotal = round2(lineDiscountRaw);

        BigDecimal afterLineDiscounts = subtotal.subtract(lineDiscountTotal);
        BigDecimal orderDiscountAmount = round2(applyDiscount(afterLineDiscounts, orderDiscount));
        BigDecimal taxableAmount = round2(afterLineDiscounts.subtract(orderDiscountAmount));
        BigDecimal taxTotal = round2(taxableAmount.multiply(taxRate));
        BigDecimal total = round2(taxableAmount.add(taxTotal));
        BigDecimal discountTotal = round2(lineDiscountTotal.add(orderDiscountAmount));

        return new CartTotals(subtotal, lineDiscountTotal, orderDiscountAmount, discountTotal, taxableAmount, taxTotal, total);
    }

    private static BigDecimal lineGross(PricingLine line) {
        return line.unitPrice().multiply(BigDecimal.valueOf(line.quantity()));
    }

    /** No discount → 0, never the full amount — see the frontend bug this exact fix was for. */
    private static BigDecimal applyDiscount(BigDecimal amount, Discount discount) {
        if (discount == null || discount.value() == null || discount.value().compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal raw = discount.type() == DiscountType.percent
            ? amount.multiply(discount.value()).divide(BigDecimal.valueOf(100), 10, RoundingMode.HALF_UP)
            : discount.value();
        // Never discount below zero, never past the amount it's applied to.
        BigDecimal floored = raw.max(BigDecimal.ZERO);
        return floored.min(amount);
    }

    private static BigDecimal round2(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
