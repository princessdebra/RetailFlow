package com.retailflow.pos.business.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BusinessInput {

    @NotBlank(message = "Business name is required")
    private String name;

    @NotBlank(message = "Pick an industry")
    private String type;

    @NotBlank(message = "Pick a currency")
    private String currency;

    @NotNull(message = "Tax rate is required")
    @DecimalMin(value = "0", message = "Must be 0 or more")
    @DecimalMax(value = "1", message = "Must be a fraction between 0 and 1")
    private BigDecimal taxRate;

    @NotBlank(message = "Pick a monogram")
    @Size(max = 2, message = "2 letters max")
    private String logoText;
}
