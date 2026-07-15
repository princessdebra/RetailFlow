package com.retailflow.pos.supplier.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class POLineInput {

    @NotBlank(message = "Pick a product")
    private String productId;

    @NotNull(message = "Enter a quantity")
    @Min(value = 1, message = "At least 1")
    private Integer quantity;

    @NotNull(message = "Enter a unit cost")
    @DecimalMin(value = "0", message = "0 or more")
    private BigDecimal unitCost;
}
