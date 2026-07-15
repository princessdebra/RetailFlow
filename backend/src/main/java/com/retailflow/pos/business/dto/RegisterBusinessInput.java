package com.retailflow.pos.business.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterBusinessInput {

    @NotBlank(message = "Name your business")
    private String name;

    @NotBlank(message = "Pick an industry")
    private String type;

    @NotBlank(message = "Pick a currency")
    private String currency;

    /** A fraction (0.16 = 16%), same convention as everywhere else taxRate appears. */
    @NotNull(message = "Tax rate is required")
    @DecimalMin(value = "0", message = "Must be 0 or more")
    @DecimalMax(value = "1", message = "Must be a fraction between 0 and 1")
    private BigDecimal taxRate;
}
