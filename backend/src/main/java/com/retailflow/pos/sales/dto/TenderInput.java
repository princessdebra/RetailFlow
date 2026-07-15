package com.retailflow.pos.sales.dto;

import com.retailflow.pos.sales.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TenderInput {

    @NotNull(message = "Pick a payment method")
    private PaymentMethod method;

    @NotNull(message = "Enter an amount")
    @DecimalMin(value = "0.01", message = "Must be greater than 0")
    private BigDecimal amount;

    /**
     * For {@code mobile} tenders: the confirmed {@link com.retailflow.pos.payment.PaymentIntent}
     * that backs this amount. Checkout refuses a mobile tender without one, so
     * the cashier can never key in a mobile payment that no customer actually made.
     */
    private String intentId;
}
