package com.retailflow.pos.sales;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Deliberately a plain JUnit test — no {@code @SpringBootTest}, no
 * database, no Spring context at all. PricingCalculator is a pure
 * function; this should be the fastest, most reliable test in the whole
 * suite to run, and the first one worth running if anything money-related
 * ever looks wrong.
 *
 * These are the same six scenarios used to verify the frontend's
 * {@code pricing.ts} (including the one that caught a real bug there —
 * see PricingCalculator's Javadoc) plus a direct port verified
 * independently against Python's {@code decimal} module while writing
 * this, since there was no JVM available to actually run it.
 */
class PricingCalculatorTest {

    private static final BigDecimal ZERO_TAX = BigDecimal.ZERO;

    @Test
    void simpleCart_noDiscountNoTax() {
        var lines = List.of(new PricingLine(bd("5"), 3, null));
        CartTotals t = PricingCalculator.computeTotals(lines, null, ZERO_TAX);
        assertEquals(bd("15.00"), t.subtotal());
        assertEquals(bd("15.00"), t.total());
    }

    @Test
    void lineDiscountPercent_plusTax() {
        var lines = List.of(new PricingLine(bd("10"), 2, new Discount(DiscountType.percent, bd("10"))));
        CartTotals t = PricingCalculator.computeTotals(lines, null, bd("0.16"));
        assertEquals(bd("20.00"), t.subtotal());
        assertEquals(bd("2.00"), t.lineDiscountTotal());
        assertEquals(bd("18.00"), t.taxableAmount());
        assertEquals(bd("2.88"), t.taxTotal());
        assertEquals(bd("20.88"), t.total());
    }

    @Test
    void orderDiscountFixed_appliedAfterLineDiscount_beforeTax() {
        var lines = List.of(
            new PricingLine(bd("50"), 1, null),
            new PricingLine(bd("30"), 1, new Discount(DiscountType.fixed, bd("5")))
        );
        CartTotals t = PricingCalculator.computeTotals(lines, new Discount(DiscountType.fixed, bd("10")), bd("0.1"));
        assertEquals(bd("80.00"), t.subtotal());
        assertEquals(bd("5.00"), t.lineDiscountTotal());
        assertEquals(bd("10.00"), t.orderDiscountAmount());
        assertEquals(bd("65.00"), t.taxableAmount());
        assertEquals(bd("6.50"), t.taxTotal());
        assertEquals(bd("71.50"), t.total());
    }

    @Test
    void lineDiscount_neverExceedsLineGross() {
        var lines = List.of(new PricingLine(bd("5"), 1, new Discount(DiscountType.fixed, bd("999"))));
        CartTotals t = PricingCalculator.computeTotals(lines, null, ZERO_TAX);
        assertEquals(bd("5.00"), t.lineDiscountTotal());
        assertEquals(bd("0.00"), t.total());
    }

    @Test
    void orderDiscount_neverDrivesTotalNegative_evenStackedWithLineDiscount() {
        var lines = List.of(new PricingLine(bd("10"), 1, new Discount(DiscountType.percent, bd("50"))));
        CartTotals t = PricingCalculator.computeTotals(lines, new Discount(DiscountType.fixed, bd("999")), bd("0.16"));
        assertEquals(bd("0.00"), t.taxableAmount());
        assertEquals(bd("0.00"), t.taxTotal());
        assertEquals(bd("0.00"), t.total());
    }

    @Test
    void realisticMultiLineCart_mixedDiscountTypes() {
        var lines = List.of(
            new PricingLine(bd("5.5"), 4, null),
            new PricingLine(bd("7.0"), 2, new Discount(DiscountType.percent, bd("20"))),
            new PricingLine(bd("4.0"), 1, null)
        );
        CartTotals t = PricingCalculator.computeTotals(lines, new Discount(DiscountType.percent, bd("5")), bd("0.16"));
        assertEquals(bd("40.00"), t.subtotal());
        assertEquals(bd("2.80"), t.lineDiscountTotal());
        assertEquals(bd("1.86"), t.orderDiscountAmount());
        assertEquals(bd("35.34"), t.taxableAmount());
        assertEquals(bd("5.65"), t.taxTotal());
        assertEquals(bd("40.99"), t.total());
    }

    @Test
    void noDiscount_contributesZero_notTheFullAmount() {
        // The exact regression case for the bug the frontend's tests caught:
        // applyDiscount(amount, null) must return 0, never `amount` itself.
        var lines = List.of(new PricingLine(bd("100"), 1, null));
        CartTotals t = PricingCalculator.computeTotals(lines, null, ZERO_TAX);
        assertEquals(bd("0.00"), t.lineDiscountTotal());
        assertEquals(bd("100.00"), t.total());
    }

    private static BigDecimal bd(String s) {
        return new BigDecimal(s);
    }
}
