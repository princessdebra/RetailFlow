package com.retailflow.pos.sales.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

/**
 * Matches the frontend's {@code SaleLine} request shape, but with an
 * important security distinction the frontend's pure-client demo never
 * needed: {@code name}, {@code sku}, and {@code unitPrice} are accepted
 * here for shape compatibility but the SERVICE NEVER TRUSTS THEM —
 * CheckoutService looks up the real product and uses ITS current name,
 * SKU, and selling price for every calculation and snapshot. Trusting a
 * client-supplied price would let a compromised or buggy frontend check
 * out at attacker-chosen prices; that's not a theoretical concern for a
 * payment-handling endpoint. {@code discount}, by contrast, genuinely is a
 * cashier's per-transaction decision and IS trusted as supplied.
 */
@Getter
@Setter
public class SaleLineInput {

    @NotBlank(message = "productId is required")
    private String productId;

    /** Accepted, never trusted — see class Javadoc. */
    private String name;

    /** Accepted, never trusted — see class Javadoc. */
    private String sku;

    /** Accepted, never trusted — see class Javadoc. */
    private java.math.BigDecimal unitPrice;

    @Min(value = 1, message = "Quantity must be at least 1")
    private int quantity;

    @Valid
    private DiscountDto discount;
}
