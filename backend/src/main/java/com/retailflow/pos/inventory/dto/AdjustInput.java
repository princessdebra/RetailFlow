package com.retailflow.pos.inventory.dto;

import com.retailflow.pos.inventory.AdjustmentReason;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdjustInput {

    @NotBlank(message = "Pick a product")
    private String productId;

    @NotNull(message = "Pick a direction")
    private AdjustDirection direction;

    @NotNull(message = "Enter a quantity")
    @Min(value = 1, message = "Enter at least 1")
    private Integer quantity;

    @NotNull(message = "Pick a reason")
    private AdjustmentReason reason;

    private String note;
}
