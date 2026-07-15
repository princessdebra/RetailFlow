package com.retailflow.pos.sales.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.math.BigDecimal;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Matches the frontend's {@code CheckoutInput}. {@code taxRate} is
 * accepted for shape compatibility but deliberately IGNORED by
 * CheckoutService — the business's own configured tax rate is used
 * instead, for the same reason a client-supplied business_id is never
 * trusted: tax rate is a business-configured value, not a per-transaction
 * decision the client should be able to override.
 */
@Getter
@Setter
public class CheckoutRequest {

    @NotEmpty(message = "The cart is empty.")
    @Valid
    private List<SaleLineInput> lines;

    @Valid
    private DiscountDto orderDiscount;

    /** Accepted, ignored — see class Javadoc. */
    private BigDecimal taxRate;

    @NotEmpty(message = "At least one tender is required.")
    @Valid
    private List<TenderInput> tenders;

    private String customerId;
    private String customerName;

    /**
     * Optional client-generated idempotency key. The offline-first till sends
     * one per queued sale so a reconnect replay is de-duplicated server-side —
     * see {@code CheckoutService}'s idempotency check.
     */
    private String clientRef;
}
