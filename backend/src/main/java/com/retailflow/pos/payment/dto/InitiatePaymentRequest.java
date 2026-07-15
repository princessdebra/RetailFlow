package com.retailflow.pos.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

/** Cashier asks the till to prompt this phone for this amount. */
@Getter
@Setter
public class InitiatePaymentRequest {

    @NotBlank(message = "Enter the customer's phone number.")
    private String phone;

    @NotNull(message = "Enter an amount.")
    @DecimalMin(value = "0.01", message = "Must be greater than 0")
    private BigDecimal amount;
}
